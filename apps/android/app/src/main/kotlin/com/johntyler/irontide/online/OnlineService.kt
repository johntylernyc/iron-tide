package com.johntyler.irontide.online

import android.content.Context
import android.os.Build
import com.johntyler.irontide.BuildConfig
import com.johntyler.irontide.engine.EngineJson
import com.johntyler.irontide.engine.FinishedWar
import com.johntyler.irontide.engine.GameStore
import com.johntyler.irontide.engine.OnlineVM
import com.johntyler.irontide.engine.jsonObj
import com.johntyler.irontide.engine.runSuspendCatching
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.io.IOException

data class OnlineRow(
    val id: String,
    val title: String,
    val status: String,
    val yourTurn: Boolean,
    val isLobby: Boolean,
    val finished: Boolean,
    val inviteCode: String? = null,
    val round: Int? = null,
) {
    val rank: Int get() = when { yourTurn -> 0; isLobby -> 1; !finished -> 2; else -> 3 }
    /** The server's status: Leave from a running game is a Forfeit (#261); a lobby or a finished game is just left. */
    val serverStatus: String get() = when { isLobby -> "lobby"; finished -> "finished"; else -> "active" }
    val leaveWord: String get() = OnlineService.leaveWord(serverStatus)
}

sealed interface SuspendedMethod {
    data object Google : SuspendedMethod
    data class Email(val email: String) : SuspendedMethod
}

data class OnlineUiState(
    val serverUrl: String = BuildConfig.DEFAULT_SERVER_URL,
    val user: ServerUser? = null,
    val authConfig: AuthConfig = AuthConfig(),
    val emailSentTo: String? = null,
    val loading: Boolean = false,
    val sending: Boolean = false,
    val sendFailed: Boolean = false,
    val rows: List<OnlineRow> = emptyList(),
    val invites: List<GameInviteDto> = emptyList(),
    val friends: FriendsResponse = FriendsResponse(),
    val blockedUsers: List<BlockedEntry> = emptyList(),
    val blockedIds: Set<String> = emptySet(),
    val openLobby: ServerGameDetail? = null,
    val pendingInviteCode: String? = null,
    val confirmJoinCode: String? = null,
    val suspendedMethod: SuspendedMethod? = null,
    val statusNote: String? = null,
    /** A game that ended without a result, opened from the list: said in a dialog, with no board to show. */
    val ended: EndedNotice? = null,
    /** Signed in: the account's reliability rates (GET /me/profile, #261), for the profile card. */
    val reliability: Reliability? = null,
    /** Signed in: the account's play-style analytics (GET /me/profile, #261), with percentiles; null otherwise. */
    val analytics: ProfileAnalytics? = null,
    /** The open game's human seats: power to the player reference, for their profile (web remote.refs). */
    val seatRefs: Map<String, String> = emptyMap(),
)

data class EndedNotice(val title: String, val note: String)

/**
 * Coordinates online play with `apps/server`: auth, lobbies, friends, WebSocket/push sync,
 * and draining `game.online.outbox` through the engine bridge's `serverView`/`ack` protocol.
 */
class OnlineService(
    context: Context,
    private val store: GameStore,
    private val scope: CoroutineScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate),
) {
    private val appContext = context.applicationContext
    private val prefs = appContext.getSharedPreferences("irontide_online", Context.MODE_PRIVATE)
    private val tokenStore = TokenStore(appContext)
    private val initialUrl = (prefs.getString(KEY_SERVER_URL, null) ?: BuildConfig.DEFAULT_SERVER_URL).let { url ->
        if (!BuildConfig.DEBUG && !url.startsWith("https://")) BuildConfig.DEFAULT_SERVER_URL else url
    }
    private val initialToken = tokenStore.getAccessToken()
    private val initialRefresh = tokenStore.getRefreshToken()

    val client = ServerClient(
        baseUrl = initialUrl,
        token = initialToken,
        refreshToken = initialRefresh,
        deviceLabel = "${Build.MANUFACTURER} ${Build.MODEL}".trim().ifBlank { "Android" },
        onTokensUpdated = { access, refresh ->
            // Commit rotated tokens synchronously on the calling IO thread so a process death cannot lose them.
            tokenStore.saveTokens(access, refresh)
            if (access == null) {
                scope.launch { handleSessionExpired() }
            }
        },
    )

    private val _state = MutableStateFlow(OnlineUiState(serverUrl = initialUrl))
    val state: StateFlow<OnlineUiState> = _state.asStateFlow()

    // Owned by Main dispatcher (`scope`); `openGameId` is volatile for reads from FCM worker threads.
    private val sendMutex = Mutex()
    private val pendingOutbox = ArrayDeque<OnlineVM.Outgoing>()
    /** This server takes several moves in one request (POST /games/:id/actions); off after one that doesn't. */
    @Volatile private var batching = true
    private var lastQueuedSeq: Int = 0
    @Volatile
    private var openGameId: String? = null
    private var openGameVersion: Int = -1
    private var openGameStatus: String? = null
    private var openGameActive: String? = null
    private var dirtyGameId: String? = null
    private var refetchingDiary: Boolean = false
    private var inForeground: Boolean = true
    private var openGameJob: Job? = null
    private var gamePushJob: Job? = null
    private var pendingOpenGameId: String? = null
    private var socketJob: Job? = null
    private var pollJob: Job? = null

    private val realtime = RealtimeSocket(
        baseUrlProvider = { client.baseUrl },
        tokenProvider = { client.token },
        onGameUpdate = { gid, ver -> handleGamePush(gid, ver) },
        onUserEvent = { withContext(Dispatchers.Main.immediate) { refresh() } },
        onAuthExpired = { client.refreshSession() },
    )

    init {
        store.onOutbox = { gameId, items -> enqueueOutbox(gameId, items) }
        store.onOnlineSync = { vm -> handleOnlineSync(vm) }
        store.onEngineRecovered = { gameId -> openGame(gameId) }
        store.onSoloOpened = { closeActiveGame() }
        store.onWarFinished = { syncProfile() }
        PushManager.ensureChannels(appContext)
        PushManager.onNewToken = { tok ->
            scope.launch { registerPushToken(tok) }
        }
        PushManager.onForegroundPush = { kind, gameId ->
            scope.launch { refresh() }
            kind == "chat" && !gameId.isNullOrBlank() && openGameId == gameId && !store.state.value.atHome
        }
    }

    fun startOnLaunch() {
        loadAuthConfig()
        if (!client.token.isNullOrBlank() || !client.refreshToken.isNullOrBlank()) {
            scope.launch {
                runSuspendCatching { client.me() }
                    .onSuccess { user ->
                        _state.update { it.copy(user = user, statusNote = null) }
                        refresh()
                        startRealtime()
                        syncPushToken()
                        consumePendingInvite()
                        consumePendingOpenGame()
                        syncProfile()
                    }
                    .onFailure { err ->
                        val note = if (err is ServerApiException && err.status == 426) {
                            err.message
                        } else {
                            "Offline or server unreachable."
                        }
                        _state.update { it.copy(statusNote = note) }
                    }
            }
        }
    }

    fun loadAuthConfig() {
        scope.launch {
            runSuspendCatching { client.authConfig() }
                .onSuccess { cfg -> _state.update { it.copy(authConfig = cfg) } }
        }
    }

    fun setServerUrl(url: String) {
        val clean = url.trim().trimEnd('/')
        if (clean.isEmpty() || clean == client.baseUrl) return
        if (!BuildConfig.DEBUG && !clean.startsWith("https://")) {
            store.showToast("Server URL must use https://")
            return
        }
        // Best-effort unregister FCM + logout on the previous server before switching endpoints.
        signOut(notifyServer = true)
        client.baseUrl = clean
        prefs.edit().putString(KEY_SERVER_URL, clean).apply()
        _state.update { it.copy(serverUrl = clean, authConfig = AuthConfig(), statusNote = null, emailSentTo = null) }
        loadAuthConfig()
    }

    fun startEmailSignIn(email: String, onSent: () -> Unit = {}) {
        val clean = email.trim().lowercase()
        if (clean.isEmpty()) return
        scope.launch {
            _state.update { it.copy(loading = true, statusNote = null) }
            runSuspendCatching { client.startEmailSignIn(clean) }
                .onSuccess {
                    _state.update { it.copy(loading = false, emailSentTo = clean, statusNote = "Check your email for a 6-digit sign-in code.") }
                    onSent()
                }
                .onFailure { err ->
                    _state.update { it.copy(loading = false, statusNote = err.message) }
                    store.showToast(err.message ?: "Couldn't send sign-in code")
                }
        }
    }

    fun resetEmailStep() {
        _state.update { it.copy(emailSentTo = null, statusNote = null) }
    }

    fun verifyEmailCode(email: String, code: String, onSuccess: () -> Unit = {}) {
        scope.launch {
            _state.update { it.copy(loading = true, statusNote = null) }
            runSuspendCatching { client.verifyEmailCode(email, code) }
                .onSuccess { auth ->
                    persistAuth(auth)
                    onSignedIn(onSuccess)
                }
                .onFailure { err ->
                    if (err is ServerApiException && err.status == 403 && err.suspended) {
                        _state.update { it.copy(loading = false, emailSentTo = null, statusNote = null, suspendedMethod = SuspendedMethod.Email(email.trim().lowercase())) }
                    } else {
                        _state.update { it.copy(loading = false, statusNote = err.message) }
                        store.showToast(err.message ?: "Invalid or expired code")
                    }
                }
        }
    }

    fun startGoogleSignIn(activityContext: Context, onSuccess: () -> Unit = {}) {
        scope.launch {
            _state.update { it.copy(loading = true, statusNote = null) }
            val clientId = _state.value.authConfig.google?.clientId
                ?: runSuspendCatching { client.authConfig() }
                    .onSuccess { cfg -> _state.update { it.copy(authConfig = cfg) } }
                    .getOrNull()?.google?.clientId
            if (clientId.isNullOrBlank()) {
                _state.update { it.copy(loading = false, statusNote = "Google sign-in isn't enabled on this server. Use email code below.") }
                return@launch
            }
            val result = GoogleSignInHelper.signIn(activityContext, clientId)
            result.onSuccess { cred ->
                runSuspendCatching { client.signInWithGoogle(cred.idToken, cred.nonce) }
                    .onSuccess { auth ->
                        persistAuth(auth)
                        onSignedIn(onSuccess)
                    }
                    .onFailure { err ->
                        if (err is ServerApiException && err.status == 403 && err.suspended) {
                            _state.update { it.copy(loading = false, statusNote = null, suspendedMethod = SuspendedMethod.Google) }
                        } else {
                            _state.update { it.copy(loading = false, statusNote = err.message) }
                            store.showToast(err.message ?: "Google sign-in failed")
                        }
                    }
            }.onFailure { err ->
                val userCancelled = err is androidx.credentials.exceptions.GetCredentialCancellationException &&
                    err.message?.contains("reauth", ignoreCase = true) != true
                val msg = when {
                    userCancelled -> null
                    err.message?.contains("reauth", ignoreCase = true) == true ->
                        "Google sign-in isn't available right now — use an emailed code below."
                    err is androidx.credentials.exceptions.NoCredentialException ->
                        "No Google account is available on this device — use emailed code below."
                    err is androidx.credentials.exceptions.GetCredentialUnsupportedException ->
                        "Google sign-in isn't supported on this device — use emailed code below."
                    else -> "Google sign-in unavailable — use emailed code below."
                }
                _state.update { it.copy(loading = false, statusNote = msg) }
                if (msg != null) store.showToast(msg)
            }
        }
    }

    fun updateProfile(
        name: String? = null,
        handle: String? = null,
        notify: Boolean? = null,
        emailTurns: String? = null,
        shareAnalytics: Boolean? = null,
        pushTeamChat: Boolean? = null,
        pushGlobalChat: Boolean? = null,
        onSaved: () -> Unit = {},
    ) {
        scope.launch {
            _state.update { it.copy(loading = true, statusNote = null) }
            runSuspendCatching {
                client.updateMe(
                    name = name,
                    handle = handle,
                    notify = notify,
                    emailTurns = emailTurns,
                    shareAnalytics = shareAnalytics,
                    pushTeamChat = pushTeamChat,
                    pushGlobalChat = pushGlobalChat,
                )
            }
                .onSuccess { user ->
                    _state.update { it.copy(user = user, loading = false, statusNote = null) }
                    store.showToast("Profile updated.")
                    onSaved()
                }
                .onFailure { err ->
                    _state.update { it.copy(loading = false, statusNote = err.message) }
                    store.showToast(err.message ?: "Couldn't update profile")
                }
        }
    }

    fun deleteAccount(onDeleted: () -> Unit = {}) {
        scope.launch {
            _state.update { it.copy(loading = true, statusNote = null) }
            runSuspendCatching { client.deleteAccount() }
                .onSuccess {
                    signOut(notifyServer = false)
                    _state.update { it.copy(loading = false) }
                    store.showToast("Account deleted.")
                    onDeleted()
                }
                .onFailure { err ->
                    _state.update { it.copy(loading = false, statusNote = err.message) }
                    store.showToast(err.message ?: "Couldn't delete account")
                }
        }
    }

    fun signOut(notifyServer: Boolean = true) {
        // Capture endpoint and tokens before clearing local state for the async logout request.
        val oldBaseUrl = client.baseUrl
        val oldAccess = client.token
        val oldRefresh = client.refreshToken
        val oldFcm = prefs.getString(KEY_FCM_TOKEN, null)
        if (notifyServer && (!oldAccess.isNullOrBlank() || !oldRefresh.isNullOrBlank())) {
            scope.launch { client.signOutRemote(oldBaseUrl, oldAccess, oldRefresh, oldFcm) }
        }
        clearLocalSession(statusNote = null)
        client.clearSession()
        tokenStore.clearTokens()
    }

    private fun handleSessionExpired() {
        val wasSignedIn = _state.value.user != null || openGameId != null || store.state.value.game?.online != null
        val note = "Your session expired. Sign in again to play online."
        clearLocalSession(statusNote = note)
        if (wasSignedIn) {
            store.showToast(note)
        }
    }

    private fun clearLocalSession(statusNote: String?) {
        socketJob?.cancel()
        socketJob = null
        pollJob?.cancel()
        pollJob = null
        realtime.clearSubscriptions()
        val hadOnlineGame = openGameId != null || store.state.value.game?.online != null
        closeActiveGame()
        if (hadOnlineGame) {
            store.send("kind" to "quit")
            store.goHome()
        }
        PushManager.setAutoInitEnabled(appContext, false)
        prefs.edit().remove(KEY_FCM_TOKEN).apply()
        _state.update {
            it.copy(
                user = null,
                emailSentTo = null,
                sendFailed = false,
                statusNote = statusNote,
                rows = emptyList(),
                invites = emptyList(),
                friends = FriendsResponse(),
                blockedUsers = emptyList(),
                blockedIds = emptySet(),
                openLobby = null,
                reliability = null,
                analytics = null,
            )
        }
    }

    fun dismissSuspended() {
        _state.update { it.copy(suspendedMethod = null, emailSentTo = null, statusNote = null) }
    }

    fun promptJoinCode(code: String) {
        val clean = code.trim()
        if (clean.isEmpty()) return
        _state.update { it.copy(confirmJoinCode = clean) }
    }

    fun dismissJoinPrompt() {
        _state.update { it.copy(confirmJoinCode = null) }
    }

    fun confirmJoinPrompt() {
        val code = _state.value.confirmJoinCode ?: return
        _state.update { it.copy(confirmJoinCode = null) }
        joinByCode(code)
    }

    private fun persistAuth(auth: AuthResponse) {
        val access = auth.effectiveAccessToken
        val refresh = auth.refreshToken.ifBlank { null }
        client.setSession(access, refresh)
        tokenStore.saveTokens(access, refresh)
        _state.update { it.copy(user = auth.user, loading = false, emailSentTo = null, statusNote = null, suspendedMethod = null) }
    }

    private fun onSignedIn(onSuccess: () -> Unit) {
        refresh()
        startRealtime()
        syncPushToken()
        consumePendingInvite()
        consumePendingOpenGame()
        syncProfile()
        onSuccess()
    }

    private var profileSyncing = false
    private var profileSyncAgain = false

    /**
     * Signed in: send the wars this device hasn't sent yet, with their lines and never their reports (POST
     * /me/profile/wars; the server ignores repeats, and a war sent before 0.4.4 gets its line now). Called at sign-in and
     * when a war finishes; a failed upload is kept and tried again next time. Web: syncProfile in profileStore.ts; iOS:
     * OnlineService.syncProfile.
     */
    fun syncProfile() {
        if (_state.value.user == null) return
        if (profileSyncing) { profileSyncAgain = true; return }
        val already = prefs.getStringSet(KEY_PROFILE_SENT, null).orEmpty().toSet()
        val todo = unsentWars(store.profile.wars.value, already)
        if (todo.isEmpty()) return
        profileSyncing = true
        scope.launch {
            val sent = already.toMutableSet()
            try {
                for (batch in todo.chunked(PROFILE_BATCH)) {
                    if (runSuspendCatching { client.uploadWars(batch) }.isFailure) break
                    batch.mapTo(sent) { it.id }
                    prefs.edit().putStringSet(KEY_PROFILE_SENT, HashSet(sent)).apply()
                }
            } finally {
                profileSyncing = false
                if (profileSyncAgain) { profileSyncAgain = false; syncProfile() }
            }
        }
    }

    fun openGameFromNotification(gameId: String) {
        val clean = gameId.trim()
        if (clean.isEmpty()) return
        if (_state.value.user != null) {
            openGame(clean)
        } else {
            pendingOpenGameId = clean
        }
    }

    fun onNotificationTap(kind: String?, gameId: String?) {
        // "removed": the server took the player out of that game (the three strike rule), so there is nothing to open
        // (iOS IronTideApp, the same rule): refresh the list instead.
        if (kind == "removed") {
            refresh()
        } else if (!gameId.isNullOrBlank()) {
            openGameFromNotification(gameId)
        } else if (kind == "friends") {
            refresh()
        }
    }

    fun onAppBackgrounded() {
        inForeground = false
        socketJob?.cancel()
        socketJob = null
        pollJob?.cancel()
        pollJob = null
        realtime.disconnect()
    }

    fun onAppResumed() {
        inForeground = true
        if (_state.value.user != null) {
            if (socketJob == null || pollJob == null) startRealtime()
            if (store.state.value.atHome) refresh()
            openGameId?.let { catchUpOpenGame(it) }
        }
    }

    private fun catchUpOpenGame(gid: String) {
        if (pendingOutbox.isNotEmpty()) return
        if (_state.value.openLobby?.id == gid) {
            // Lobby seats can change without moving the game version; reload in full.
            scheduleGamePush(gid, delayMs = 0L)
            return
        }
        scope.launch {
            runSuspendCatching { client.getVersion(gid) }.onSuccess { v ->
                if (openGameId == gid && (v.version != openGameVersion || (v.status != "lobby" && _state.value.openLobby?.id == gid))) {
                    handleGamePush(gid, v.version)
                }
            }
        }
    }

    private fun consumePendingOpenGame() {
        val gid = pendingOpenGameId ?: return
        pendingOpenGameId = null
        openGame(gid)
    }

    private fun syncPushToken() {
        scope.launch {
            val tok = PushManager.fetchFcmToken(appContext) ?: return@launch
            registerPushToken(tok)
        }
    }

    private suspend fun registerPushToken(token: String) {
        if (client.token.isNullOrBlank() || token.isBlank()) return
        runSuspendCatching { client.registerDevice(token) }
            .onSuccess { prefs.edit().putString(KEY_FCM_TOKEN, token).apply() }
    }

    private fun consumePendingInvite() {
        val code = _state.value.pendingInviteCode ?: return
        _state.update { it.copy(pendingInviteCode = null) }
        joinByCode(code)
    }

    fun refresh() {
        if (client.token.isNullOrBlank()) return
        scope.launch {
            _state.update { it.copy(loading = true) }
            runSuspendCatching {
                val games = client.listGames()
                val invites = runSuspendCatching { client.getInvites() }.getOrDefault(emptyList())
                val friends = runSuspendCatching { client.getFriends() }.getOrDefault(FriendsResponse())
                val blocks = runSuspendCatching { client.getBlocks() }.getOrDefault(emptyList())
                Triple(games, invites, friends to blocks)
            }.onSuccess { (games, invites, social) ->
                val (friends, blocks) = social
                val rows = games.map { g ->
                    val isLobby = g.status == "lobby"
                    val finished = g.status == "finished"
                    val yourTurn = g.status == "active" && g.active != null && g.active in g.mine
                    val status = when {
                        isLobby -> "Lobby · waiting for players"
                        finished -> finishedText(g.winner, g.endedReason, g.endedTitle)
                        yourTurn -> "Your turn · Round ${g.roundInt ?: 1}"
                        else -> "Waiting for ${g.active?.let { store.powerName(it) } ?: "opponent"}"
                    }
                    OnlineRow(g.id, g.name, status, yourTurn, isLobby, finished, null, g.roundInt)
                }.sortedBy { it.rank }
                _state.update {
                    it.copy(
                        loading = false,
                        rows = rows,
                        invites = invites,
                        friends = friends,
                        blockedUsers = blocks,
                        blockedIds = blocks.map { b -> b.id }.toSet(),
                    )
                }
            }.onFailure { err ->
                _state.update { it.copy(loading = false, statusNote = err.message) }
            }
        }
    }

    fun createLobby(
        name: String,
        players: Int,
        hostGroup: Int,
        turnHours: Double,
        toggles: Map<String, Boolean>,
        inviteFriendIds: List<String> = emptyList(),
        onDone: (String) -> Unit = {},
    ) {
        scope.launch {
            runSuspendCatching { client.createLobby(name, players, hostGroup, turnHours, toggles = toggles, inviteFriendIds = inviteFriendIds) }
                .onSuccess { res ->
                    store.showToast("Lobby created · code ${res.inviteCode}")
                    refresh()
                    openGame(res.id)
                    onDone(res.inviteCode)
                }
                .onFailure { store.showToast(it.message ?: "Couldn't create lobby") }
        }
    }

    fun findGame(players: Int = 2) {
        scope.launch {
            runSuspendCatching { client.matchmake(players) }
                .onSuccess { res ->
                    refresh()
                    openGame(res.id)
                    if (!res.started) store.showToast("Opened a public lobby — waiting for opponent…")
                }
                .onFailure { store.showToast(it.message ?: "Matchmaking failed") }
        }
    }

    fun joinByCode(code: String, onJoined: () -> Unit = {}) {
        val clean = code.trim()
        if (clean.isEmpty()) return
        if (_state.value.user == null) {
            _state.update { it.copy(pendingInviteCode = clean) }
            if (client.token.isNullOrBlank() && client.refreshToken.isNullOrBlank()) {
                store.showToast("Sign in to join invite $clean")
            }
            return
        }
        scope.launch {
            runSuspendCatching { client.joinLobbyByCode(clean) }
                .onSuccess { res ->
                    refresh()
                    openGame(res.id)
                    onJoined()
                }
                .onFailure { store.showToast(it.message ?: "Couldn't join game") }
        }
    }

    fun openGame(id: String) {
        openGameJob?.cancel()
        openGameJob = scope.launch {
            runSuspendCatching { client.getGameEnvelope(id) }
                .onSuccess { env ->
                    val prevId = openGameId
                    if (prevId != null && prevId != id) {
                        realtime.unsubscribe(prevId)
                    }
                    openGameId = id
                    openGameVersion = env.detail.version
                    lastQueuedSeq = 0
                    pendingOutbox.clear()
                    realtime.subscribe(id)
                    if (env.detail.endedReason != null) {
                        // Its board was on the old map and isn't sent: say why and stay on the home screen.
                        showEnded(id, env.detail)
                    } else if (env.detail.state == null || env.detail.status == "lobby") {
                        store.goHome()
                        _state.update { it.copy(openLobby = env.detail) }
                    } else {
                        _state.update { it.copy(openLobby = null) }
                        syncToStore(env, ack = 0, reveal = true)
                    }
                }
                .onFailure { store.showToast(it.message ?: "Couldn't open match") }
        }
    }

    fun startLobbyNow(id: String) {
        scope.launch {
            runSuspendCatching { client.startLobbyNowEnvelope(id) }
                .onSuccess { env ->
                    _state.update { it.copy(openLobby = null) }
                    openGameId = id
                    lastQueuedSeq = 0
                    pendingOutbox.clear()
                    syncToStore(env, ack = 0, reveal = true)
                    refresh()
                }
                .onFailure { store.showToast(it.message ?: "Couldn't start game") }
        }
    }

    /** A game that ended without a result: no board (it was on the old map), the notice instead, and no more live notes. */
    private fun showEnded(id: String, detail: ServerGameDetail) {
        store.goHome()
        if (openGameId == id) {
            realtime.unsubscribe(id)
            openGameId = null
            openGameVersion = -1
        }
        _state.update { it.copy(openLobby = null, ended = EndedNotice(detail.endedTitle ?: ENDED_FALLBACK, detail.endedNote ?: "")) }
    }

    fun dismissEnded() {
        _state.update { it.copy(ended = null) }
    }

    fun closeLobbyModal() {
        val lobbyId = _state.value.openLobby?.id
        if (lobbyId != null && openGameId == lobbyId) {
            realtime.unsubscribe(lobbyId)
            openGameId = null
            openGameVersion = -1
        }
        _state.update { it.copy(openLobby = null) }
    }

    fun leaveGame(id: String) {
        scope.launch {
            runSuspendCatching { client.leaveGame(id) }
                .onSuccess {
                    val wasActive = openGameId == id || store.state.value.game?.online?.gameId == id
                    if (openGameId == id) closeActiveGame()
                    if (wasActive) {
                        store.send("kind" to "quit")
                        store.goHome()
                    }
                    if (_state.value.openLobby?.id == id) _state.update { it.copy(openLobby = null) }
                    store.showToast("You left the game.")
                    refresh()
                }
                .onFailure { store.showToast(it.message ?: "Couldn't leave game") }
        }
    }

    /**
     * The account's reliability rates (GET /me/profile) for the profile card (web ProfileCard, iOS
     * OnlineService.loadProfile). Neither a forfeit nor a removal is a loss, so this device's record is untouched.
     */
    fun loadProfile() {
        if (_state.value.user == null) { _state.update { it.copy(reliability = null, analytics = null) }; return }
        scope.launch {
            runSuspendCatching { client.getProfile() }
                .onSuccess { r ->
                    _state.update { it.copy(reliability = if (it.user != null) r.reliability else null, analytics = if (it.user != null) r.analytics else null) }
                }
        }
    }

    /** Another player's profile for the player sheet (web PlayerSheet, iOS PlayerSheet): GET /players/<ref>/profile. */
    suspend fun playerProfile(ref: String): PlayerProfile = client.getPlayerProfile(ref)

    fun closeActiveGame() {
        openGameJob?.cancel()
        openGameJob = null
        gamePushJob?.cancel()
        gamePushJob = null
        openGameId?.let { realtime.unsubscribe(it) }
        openGameId = null
        openGameVersion = -1
        refetchingDiary = false
        lastQueuedSeq = 0
        pendingOutbox.clear()
        _state.update { it.copy(openLobby = null, sendFailed = false, seatRefs = emptyMap()) }
    }

    // ---------- safety ----------

    fun blockPower(power: String, alias: String? = null) {
        val gid = openGameId ?: return
        scope.launch {
            runSuspendCatching { client.blockByGamePower(gid, power) }
                .onSuccess {
                    store.showToast("${alias ?: "Player"} blocked.")
                    refresh()
                    runSuspendCatching { client.getGameEnvelope(gid, diary = diaryClaimFor(gid)) }.onSuccess { env ->
                        if (openGameId == gid && env.detail.state != null) syncToStore(env, ack = 0, reveal = false)
                    }
                }
                .onFailure { store.showToast(it.message ?: "Couldn't block player") }
        }
    }

    fun unblockUser(userId: String) {
        scope.launch {
            runSuspendCatching { client.unblockUser(userId) }
                .onSuccess {
                    _state.update { cur ->
                        cur.copy(
                            blockedUsers = cur.blockedUsers.filterNot { it.id == userId },
                            blockedIds = cur.blockedIds - userId,
                        )
                    }
                    store.showToast("Player unblocked.")
                    openGameId?.let { gid ->
                        runSuspendCatching { client.getGameEnvelope(gid) }.onSuccess { env ->
                            if (openGameId == gid && env.detail.state != null) syncToStore(env, ack = 0, reveal = false)
                        }
                    }
                }
                .onFailure { store.showToast(it.message ?: "Couldn't unblock player") }
        }
    }

    fun reportMessage(messageId: Int, reason: String = "in-game report") {
        val gid = openGameId ?: return
        scope.launch {
            runSuspendCatching { client.reportChatMessage(gid, messageId, reason) }
                .onSuccess { store.showToast("Report submitted.") }
                .onFailure { store.showToast(it.message ?: "Couldn't submit report") }
        }
    }

    // ---------- friends & invites ----------

    fun addFriend(handle: String) {
        scope.launch {
            runSuspendCatching { client.addFriend(handle) }
                .onSuccess {
                    store.showToast("Friend request sent.")
                    refresh()
                }
                .onFailure { store.showToast(it.message ?: "Couldn't add friend") }
        }
    }

    fun acceptFriend(userId: String) {
        scope.launch {
            runSuspendCatching { client.acceptFriend(userId) }
                .onSuccess { refresh() }
                .onFailure { store.showToast(it.message ?: "Couldn't accept friend") }
        }
    }

    fun removeFriend(userId: String) {
        scope.launch {
            runSuspendCatching { client.removeFriend(userId) }
                .onSuccess { refresh() }
                .onFailure { store.showToast(it.message ?: "Couldn't remove friend") }
        }
    }

    fun inviteFriendToGame(gameId: String, handle: String) {
        scope.launch {
            runSuspendCatching { client.sendGameInvite(gameId, handle, byHandle = true) }
                .onSuccess { store.showToast("Invite sent to @$handle") }
                .onFailure { store.showToast(it.message ?: "Couldn't send invite") }
        }
    }

    fun acceptInvite(inviteId: String) {
        scope.launch {
            runSuspendCatching { client.acceptInvite(inviteId) }
                .onSuccess { res ->
                    refresh()
                    openGame(res.id)
                }
                .onFailure { store.showToast(it.message ?: "Couldn't accept invite") }
        }
    }

    fun declineInvite(inviteId: String) {
        scope.launch {
            runSuspendCatching { client.declineInvite(inviteId) }
                .onSuccess { refresh() }
                .onFailure { store.showToast(it.message ?: "Couldn't decline invite") }
        }
    }

    // ---------- bridge serverView sync & outbox ----------

    private fun diaryClaimFor(gameId: String): OnlineVM.DiaryClaim? {
        val online = store.state.value.game?.online ?: return null
        return if (online.gameId == gameId) online.diary else null
    }

    private fun handleOnlineSync(vm: OnlineVM) {
        if (vm.gameId != openGameId) return
        if (vm.refetchDiary == true && !refetchingDiary && pendingOutbox.isEmpty()) {
            refetchingDiary = true
            scheduleGamePush(vm.gameId, delayMs = 0L, fullDiary = true)
        }
    }

    private fun syncToStore(env: ServerGameEnvelope, ack: Int, reveal: Boolean) {
        refetchingDiary = false
        if (env.detail.state == null) return
        openGameVersion = env.detail.version
        openGameStatus = env.detail.status
        openGameActive = env.detail.state.jsonObject["active"]?.jsonPrimitive?.contentOrNull
        val refs = env.detail.seats.mapNotNull { s -> s.userId?.takeIf { s.kind == "human" }?.let { s.power to it } }.toMap()
        if (refs != _state.value.seatRefs) _state.update { it.copy(seatRefs = refs) }
        val event = jsonObj("kind" to "serverView", "view" to env.raw, "ack" to ack)
        if (reveal) store.openFromOnline(event) else store.send(event)
    }

    private fun enqueueOutbox(gameId: String, items: List<OnlineVM.Outgoing>) {
        if (openGameId != gameId || items.isEmpty()) return
        var added = false
        for (item in items) {
            if (item.seq > lastQueuedSeq) {
                lastQueuedSeq = item.seq
                pendingOutbox.addLast(item)
                added = true
            }
        }
        if (added) drainOutbox()
    }

    fun retryOutbox() {
        if (pendingOutbox.isEmpty()) {
            _state.update { it.copy(sendFailed = false) }
            openGameId?.let { scheduleGamePush(it, delayMs = 0L) }
            return
        }
        _state.update { it.copy(sendFailed = false) }
        drainOutbox()
    }

    private fun drainOutbox() {
        val id = openGameId ?: return
        scope.launch {
            sendMutex.withLock {
                if (pendingOutbox.isEmpty()) return@withLock
                _state.update { it.copy(sending = true, sendFailed = false) }
                var currentItem: OnlineVM.Outgoing? = null
                try {
                    while (pendingOutbox.isNotEmpty()) {
                        if (openGameId != id) {
                            pendingOutbox.clear()
                            return@withLock
                        }
                        // Two or more moves in a row with no dice go in one request (#244); dice, undo and cancel still go one at a time.
                        val run = if (batching) batchOf(pendingOutbox) else emptyList()
                        if (run.size > 1) {
                            currentItem = run.first() // a lost answer keeps the batch at the head for Retry: its request ids make a resend safe
                            val r = try {
                                client.sendActionsEnvelope(id, run, diaryClaimFor(id))
                            } catch (e: ServerApiException) {
                                if (e.status != 404) throw e
                                batching = false // a server without batches: one at a time from here on
                                continue
                            }
                            currentItem = null
                            val applied = r.applied
                            if (applied == null || applied < 1 || applied > run.size) { batching = false; continue }
                            repeat(applied) { i -> if (pendingOutbox.firstOrNull() === run[i]) pendingOutbox.removeFirst() }
                            if (openGameId != id) return@withLock
                            val prevActive = openGameActive
                            val prevStatus = openGameStatus
                            syncToStore(r.game, ack = run[applied - 1].seq, reveal = false)
                            // a refused move: the same as one refused on its own (drop what is queued, load the game again)
                            if (r.refused != null) throw ServerApiException(422, r.refused)
                            if (openGameActive != prevActive || openGameStatus != prevStatus) refresh()
                            continue
                        }
                        val item = pendingOutbox.first()
                        currentItem = item
                        val updated = sendOutboxItemWithRetry(id, item)
                        currentItem = null
                        // openGame, startLobbyNow and closeActiveGame clear the queue while a send is suspended, so
                        // pop only our own item, and drop the result once another game (or none) is open.
                        if (pendingOutbox.firstOrNull() === item) pendingOutbox.removeFirst()
                        if (openGameId != id) return@withLock
                        if (updated == null) continue
                        val prevActive = openGameActive
                        val prevStatus = openGameStatus
                        syncToStore(updated, ack = item.seq, reveal = false)
                        if (openGameActive != prevActive || openGameStatus != prevStatus) {
                            refresh()
                        }
                    }
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Exception) {
                    // A failure for a game that is no longer open must not touch the queue or UI of the one that is.
                    if (openGameId != id) return@withLock
                    val transient = e is IOException || (e is ServerApiException && (e.status == 429 || e.status >= 500))
                    if (transient && currentItem != null && currentItem.requestId.isNotBlank()) {
                        // Keep the idempotent item at the head of the queue so Retry re-sends it safely.
                        _state.update { it.copy(sendFailed = true) }
                        store.send(jsonObj("kind" to "serverOffline"))
                        val offline = store.state.value.game?.online?.offline
                        store.showToast(offline?.title ?: "Couldn't reach the server — tap Retry.")
                    } else {
                        pendingOutbox.clear()
                        _state.update { it.copy(sendFailed = false) }
                        store.send(jsonObj("kind" to "serverFailed", "message" to (e.message ?: "Sync error; refreshing")))
                        val recovered = runSuspendCatching { client.getGameEnvelope(id) }.onSuccess { env ->
                            if (openGameId == id && env.detail.state != null) syncToStore(env, ack = 0, reveal = false)
                        }.isSuccess
                        if (!recovered && openGameId == id) {
                            scheduleGamePush(id, delayMs = 2_500L)
                        }
                    }
                } finally {
                    _state.update { it.copy(sending = false) }
                    val pendingGid = dirtyGameId
                    if (pendingGid != null && pendingGid == openGameId && pendingOutbox.isEmpty()) {
                        dirtyGameId = null
                        scheduleGamePush(pendingGid, delayMs = 200L)
                    }
                }
            }
        }
    }

    private suspend fun sendOutboxItemWithRetry(gameId: String, item: OnlineVM.Outgoing): ServerGameEnvelope? {
        suspend fun attempt(): ServerGameEnvelope? {
            val claim = diaryClaimFor(gameId)
            return when (item.kind) {
                "action" -> {
                    val actionJson = item.action?.let { EngineJson.parseToJsonElement(it) } ?: JsonNull
                    val expectJson = item.expect?.let { EngineJson.parseToJsonElement(it) }
                    client.sendActionEnvelope(gameId, actionJson, requestId = item.requestId, expect = expectJson, diary = claim)
                }
                "undo" -> client.undoEnvelope(gameId, requestId = item.requestId, diary = claim)
                "cancel" -> {
                    val indices = item.cancel?.let { raw ->
                        runCatching { EngineJson.parseToJsonElement(raw).jsonArray.mapNotNull { it.jsonPrimitive.intOrNull } }.getOrNull()
                    } ?: throw ServerApiException(0, "Couldn't read that order.")
                    client.cancelOrdersEnvelope(gameId, indices, requestId = item.requestId, diary = claim)
                }
                else -> null
            }
        }
        return try {
            attempt()
        } catch (e: ServerApiException) {
            // Retry once on transient 429/5xx: actions and undos both carry an idempotent requestId.
            if ((e.status == 429 || e.status >= 500) && item.requestId.isNotBlank()) {
                val waitMs = e.retryAfterSec?.let { it * 1_000L } ?: if (e.status == 429) 2_000L else 800L
                delay(waitMs.coerceIn(500L, 15_000L))
                attempt()
            } else {
                throw e
            }
        } catch (e: IOException) {
            if (item.requestId.isNotBlank()) {
                delay(800L)
                attempt()
            } else {
                throw e
            }
        }
    }

    private suspend fun handleGamePush(gid: String, version: Int?) {
        withContext(Dispatchers.Main.immediate) {
            if (openGameId != gid) return@withContext
            if (version != null && version == openGameVersion) return@withContext
            if (pendingOutbox.isNotEmpty()) {
                // Re-fetch once the in-flight outbox finishes draining.
                dirtyGameId = gid
                return@withContext
            }
            scheduleGamePush(gid, delayMs = 250L)
        }
    }

    private fun scheduleGamePush(gid: String, delayMs: Long, fullDiary: Boolean = false) {
        gamePushJob?.cancel()
        gamePushJob = scope.launch {
            if (delayMs > 0L) delay(delayMs)
            if (openGameId != gid || pendingOutbox.isNotEmpty()) return@launch
            val claim = if (fullDiary) null else diaryClaimFor(gid)
            runSuspendCatching { client.getGameEnvelope(gid, diary = claim) }.onSuccess { env ->
                if (openGameId != gid || pendingOutbox.isNotEmpty()) return@onSuccess
                val prevStatus = openGameStatus
                val prevActive = openGameActive
                openGameVersion = env.detail.version
                openGameStatus = env.detail.status
                openGameActive = env.detail.state?.jsonObject?.get("active")?.jsonPrimitive?.contentOrNull
                if (env.detail.endedReason != null) {
                    // ended while open (the 0.4.2 deploy): off the board, which can't be drawn on this map
                    showEnded(gid, env.detail)
                } else if (env.detail.status == "lobby" || env.detail.state == null) {
                    _state.update { it.copy(openLobby = env.detail) }
                } else {
                    val wasLobby = _state.value.openLobby?.id == gid
                    if (wasLobby) _state.update { it.copy(openLobby = null) }
                    syncToStore(env, ack = 0, reveal = wasLobby)
                }
                // Only refresh home lists when visible or when game status/active power changes.
                if (store.state.value.atHome || openGameStatus != prevStatus || openGameActive != prevActive) {
                    refresh()
                }
            }.onFailure {
                if (fullDiary) refetchingDiary = false
            }
        }
    }

    private fun startRealtime() {
        if (!inForeground) return
        socketJob?.cancel()
        socketJob = scope.launch { realtime.runLoop() }
        pollJob?.cancel()
        pollJob = scope.launch {
            while (isActive) {
                delay(30_000)
                if (!inForeground || realtime.isConnected || client.token.isNullOrBlank()) continue
                if (store.state.value.atHome) refresh()
                openGameId?.let { catchUpOpenGame(it) }
            }
        }
    }

    fun close() {
        PushManager.onNewToken = null
        PushManager.onForegroundPush = null
        openGameJob?.cancel()
        gamePushJob?.cancel()
        socketJob?.cancel()
        pollJob?.cancel()
        realtime.close()
        scope.cancel()
    }

    companion object {
        /** Moves that roll dice: the server takes them one at a time (apps/server/src/games.ts BATCH_NEVER). */
        val DICE_MOVES = setOf("fight", "retreat", "raid", "research")
        /** The most moves sent in one request (the server takes up to 100). iOS: OnlineService.batchMax. */
        const val BATCH_MAX = 50

        /** The moves at the head of the queue that can go in one request: plain moves with no dice, in order. iOS: OnlineService.batch. */
        fun batchOf(box: Iterable<OnlineVM.Outgoing>): List<OnlineVM.Outgoing> {
            val out = mutableListOf<OnlineVM.Outgoing>()
            for (x in box) {
                if (out.size >= BATCH_MAX || x.kind != "action") break
                val type = x.action?.let { runCatching { EngineJson.parseToJsonElement(it).jsonObject["type"]?.jsonPrimitive?.contentOrNull }.getOrNull() } ?: break
                if (type in DICE_MOVES) break
                out.add(x)
            }
            return out
        }

        private const val KEY_SERVER_URL = "serverUrl"
        private const val KEY_FCM_TOKEN = "fcmToken"
        /** The ids of the wars this device has sent to the account (web: ironTide.profileSent.v1). */
        private const val KEY_PROFILE_SENT = "ironTide.profileSent.v1"
        /** The most wars sent in one request (web and iOS: 500). */
        const val PROFILE_BATCH = 500

        /** The wars not yet sent to the account (`sent` holds the ids already sent), oldest first. iOS: ProfileStore.unsent. */
        fun unsentWars(wars: List<FinishedWar>, sent: Set<String>): List<FinishedWar> = wars.asReversed().filter { it.id !in sent }

        /** Matches web `LEAVE_NOTE` (lobbyCopy.ts) and iOS `OnlineService.leaveNote`: a lobby or a finished game. */
        const val LEAVE_NOTE =
            "Your powers go to the CPU (in a lobby, your seat opens up) and the game comes off your list. You stop getting its notifications."

        /** Matches web `FORFEIT_NOTE` (lobbyCopy.ts) and iOS `OnlineService.forfeitWarning`: a running game (#261). */
        const val FORFEIT_NOTE =
            "Your powers go to the CPU and the game comes off your list. A forfeit doesn't count as a loss, but it shows in your profile's forfeit rate."

        /** Matches web `Leave "<name>"?` and iOS `SettingsView.leaveTitle`. */
        fun leaveTitle(name: String): String = "Leave \"$name\"?"

        /** Matches web `Forfeit "<name>"?` (leaveAsk) and iOS `SettingsView.forfeitTitle`. */
        fun forfeitTitle(name: String): String = "Forfeit \"$name\"?"

        /** Leave from a running game is a Forfeit (web `leaveWord`, iOS `OnlineService.leaveWord`). */
        fun leaveWord(status: String): String = if (status == "active") "Forfeit" else "Leave"

        /** The confirmation's title and note for a game in this server status (web `leaveAsk`). */
        fun leaveTitle(name: String, status: String): String = if (status == "active") forfeitTitle(name) else leaveTitle(name)
        fun leaveMessage(status: String): String = if (status == "active") FORFEIT_NOTE else LEAVE_NOTE

        // The profile's reliability rates (#261), each out of every online game the player started. Matches web
        // forfeitNote / timeoutNote / graceNote (idleText.ts) and iOS OnlineService, word for word. Rounds .5 up like
        // JS Math.round (kotlin.math.round rounds half to even).
        private fun pct(n: Int, games: Int): String =
            "${if (games > 0) kotlin.math.floor(100.0 * n / games + 0.5).toInt() else 0}%"
        private fun ofGames(n: Int, games: Int): String = "$n of $games online game${if (games == 1) "" else "s"}"
        /** Left a running game (Forfeit) before it finished. */
        fun forfeitNote(forfeits: Int, games: Int): String = "${pct(forfeits, games)} · forfeited ${ofGames(forfeits, games)}"
        /** Removed for not playing, after the grace periods (the three strike rule). */
        fun timeoutNote(timeouts: Int, games: Int): String = "${pct(timeouts, games)} · removed from ${ofGames(timeouts, games)} for not playing"
        /** Used at least one grace period: a turn that timed out. */
        fun graceNote(graced: Int, games: Int): String = "${pct(graced, games)} · used a grace period in ${ofGames(graced, games)}"

        /** The median time the player takes over a turn they play (web turnTimeNote, idleText.ts, word for word). */
        fun turnTimeNote(minutes: Double): String {
            if (minutes < 1) return "under a minute a turn"
            if (minutes < 90) {
                val m = kotlin.math.floor(minutes + 0.5).toLong()
                return "about $m minute${if (m == 1L) "" else "s"} a turn"
            }
            val h = kotlin.math.floor(minutes / 6 + 0.5) / 10
            return "about ${PlayStyleText.jsNum(h)} hour${if (h == 1.0) "" else "s"} a turn"
        }

        // The turn timer's wording (web idleText.ts timerNote / strikesNote, iOS OnlineService, word for word): a timed-out
        // turn gets a grace period, and after the last one a timeout removes the player (server games.ts passOverdue).
        /** What happens at the deadline `at`, written as this device writes a date and time. */
        fun timerNote(at: String, holds: Boolean, grace: Boolean): String = when {
            holds && grace -> "Grace period: play by $at, or the CPU takes over your seat."
            holds -> "Your turn times out at $at."
            grace -> "Grace period: this turn runs out at $at."
            else -> "This turn times out at $at."
        }

        /** Your timeouts in this game, once you have one. */
        fun strikesNote(timeouts: Int, maxGrace: Int): String? = when {
            timeouts <= 0 -> null
            timeouts >= maxGrace -> "You have used all $maxGrace grace periods in this game: the next timeout removes you."
            else -> "Grace periods used in this game: $timeouts of $maxGrace. After that, a timeout removes you."
        }

        /** Matches web `ENDED_FALLBACK` (lobbyCopy.ts) and iOS `OnlineService.endedFallback`. */
        const val ENDED_FALLBACK = "Ended without a result"

        /** A finished game's line in the list (web `finishedText`, iOS `OnlineService.finishedText`). */
        fun finishedText(winner: String?, endedReason: String?, endedTitle: String?): String = when {
            endedReason != null -> endedTitle ?: ENDED_FALLBACK
            winner != null -> "Finished · $winner"
            else -> "Finished"
        }

        /** Matches web `EMAIL_TURNS` (Account.tsx) and iOS `AccountView.emailTurnChoices`. */
        val EMAIL_TURN_CHOICES: List<Pair<String, String>> = listOf(
            "fallback" to "Only when I don't get a push notification",
            "always" to "Always",
            "never" to "Never",
        )
    }
}
