package com.johntyler.irontide.engine

import android.content.Context
import android.content.SharedPreferences
import android.view.accessibility.AccessibilityManager
import com.johntyler.irontide.map.MapData
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import java.io.File
import java.util.concurrent.atomic.AtomicReference
import kotlin.random.Random

data class FocusRequest(val loc: String, val n: Int)

data class AppUiState(
    val ready: Boolean = false,
    val recovering: Boolean = false,
    val atHome: Boolean = true,
    val soloSaved: Boolean = false,
    val rules: Rules = Rules(),
    val rulebook: Rulebook = Rulebook(),
    val mapData: MapData? = null,
    val game: GameVM? = null,
    val replay: ReplayItem? = null,
    val toast: String? = null,
    val focus: FocusRequest? = null,
    val animatedDice: Boolean = false,
    /** Show the CPU turn summary card when my turn starts after CPU turns (#294); kept here, the bridge holds it in memory. */
    val cpuSummary: Boolean = true,
    val error: String? = null,
)

/** Holds game UI state, local save persistence, and bot turn scheduling across configuration changes. */
class GameStore(
    private val context: Context,
    private val engine: EngineHost,
    private val scope: CoroutineScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate),
) {
    private val prefs: SharedPreferences = context.getSharedPreferences("irontide_prefs", Context.MODE_PRIVATE)
    private val saveFile = File(context.filesDir, "ironTide.save.json")
    val profile = ProfileStore(File(context.filesDir, "ironTide.profile.json"))

    private val _state = MutableStateFlow(
        AppUiState(
            soloSaved = saveFile.exists() && saveFile.length() > 0,
            animatedDice = prefs.getBoolean(KEY_ANIMATED_DICE, false),
            cpuSummary = prefs.getBoolean(KEY_CPU_SUMMARY, true),
        ),
    )
    val state: StateFlow<AppUiState> = _state.asStateFlow()

    var paused: Boolean = false
        set(value) {
            field = value
            if (value) botJob?.cancel() else scheduleBot()
        }

    /** Called when the engine queues online actions to send to the server. */
    var onOutbox: ((gameId: String, items: List<OnlineVM.Outgoing>) -> Unit)? = null

    /** Called on each bridge state update while an online game is active (e.g. diary tail resync). */
    var onOnlineSync: ((OnlineVM) -> Unit)? = null

    /** Called if the V8 sandbox restarts while an online game is active so OnlineService can re-sync it. */
    var onEngineRecovered: ((onlineGameId: String) -> Unit)? = null

    /** Called when a solo/hotseat game is opened or resumed so OnlineService closes any active online session. */
    var onSoloOpened: (() -> Unit)? = null

    /** Called when a finished war is recorded in the profile so OnlineService can send it to the account. */
    var onWarFinished: (() -> Unit)? = null

    /** `quiet`: a setting for the bridge whose answer isn't shown (it must not mark the app ready mid-boot). */
    private data class EngineCommand(val event: JsonObject, val onFailed: (() -> Unit)? = null, val quiet: Boolean = false)

    private val commandQueue = Channel<EngineCommand>(Channel.UNLIMITED)
    private var botJob: Job? = null
    private var toastJob: Job? = null
    private var loadJob: Job? = null
    private var advanceWaitJob: Job? = null
    @OptIn(ExperimentalCoroutinesApi::class)
    private val saveDispatcher = Dispatchers.IO.limitedParallelism(1)
    private val pendingSave = AtomicReference<String?>(null)
    private var saveJob: Job? = null
    private var inFlight = 0
    private val bootReady = CompletableDeferred<Unit>()
    @Volatile
    private var suppressAutoLoad = false

    val advancing: Boolean
        get() = _state.value.game?.online?.advancing == true

    init {
        // Single FIFO worker ensures rapid taps and engine updates always apply in submission order.
        scope.launch {
            for (cmd in commandQueue) {
                try {
                    val vm = engine.send(cmd.event)
                    if (!cmd.quiet) apply(vm)
                } catch (e: CancellationException) {
                    inFlight = (inFlight - 1).coerceAtLeast(0)
                    throw e
                } catch (_: EngineRestartedException) {
                    inFlight = (inFlight - 1).coerceAtLeast(0)
                    recoverAfterEngineRestart()
                } catch (t: Throwable) {
                    inFlight = (inFlight - 1).coerceAtLeast(0)
                    if (cmd.onFailed != null) cmd.onFailed.invoke() else showToast(t.message ?: "Engine error")
                    scheduleBot()
                }
            }
        }
    }

    private var screenReaderListener: AccessibilityManager.TouchExplorationStateChangeListener? = null

    /**
     * The bridge works out battle odds for the spoken destination labels only while a screen reader (TalkBack, which
     * turns on touch exploration) runs (#244). iOS: GameStore.watchVoiceOver.
     */
    private fun watchScreenReader() {
        val am = context.getSystemService(Context.ACCESSIBILITY_SERVICE) as? AccessibilityManager ?: return
        commandQueue.trySend(EngineCommand(jsonObj("kind" to "voiceOver", "on" to am.isTouchExplorationEnabled), quiet = true))
        if (screenReaderListener != null) return
        // turned on mid-game: tell the bridge, then show the view again so the spoken labels carry their odds
        val l = AccessibilityManager.TouchExplorationStateChangeListener { on -> send("kind" to "voiceOver", "on" to on) }
        am.addTouchExplorationStateChangeListener(l)
        screenReaderListener = l
    }

    /** The bridge defaults the CPU turn summary to on and keeps it in memory only: tell it the saved setting. */
    private fun sendCpuSummarySetting() {
        commandQueue.trySend(EngineCommand(jsonObj("kind" to "setCpuSummary", "on" to _state.value.cpuSummary), quiet = true))
    }

    private fun recoverAfterEngineRestart() {
        watchScreenReader() // a new V8 sandbox starts with the bridge's default (no screen reader)
        sendCpuSummarySetting()
        val onlineId = _state.value.game?.online?.gameId
        if (!onlineId.isNullOrBlank()) {
            showToast("Reconnecting game engine…")
            onEngineRecovered?.invoke(onlineId)
        } else if (_state.value.soloSaved && !_state.value.atHome) {
            showToast("Restoring game…")
            loadSaved()
        } else {
            showToast("Game engine restarted.")
        }
    }

    fun boot(demo: String? = null) {
        scope.launch {
            try {
                val rules = engine.rules()
                val rulebook = loadRulebook()
                val mapData = withContext(Dispatchers.IO) { runCatching { MapData.load(context.applicationContext) }.getOrNull() }
                val saved = readSavedGame()
                val crashed = prefs.getBoolean(KEY_UNFINISHED, false)
                _state.update {
                    it.copy(
                        rules = rules,
                        rulebook = rulebook,
                        mapData = mapData,
                        soloSaved = saved != null,
                    )
                }
                bootReady.complete(Unit)
                watchScreenReader()
                sendCpuSummarySetting()
                when {
                    suppressAutoLoad -> _state.update { it.copy(ready = true) }
                    demo != null -> applyDemo(demo, rules)
                    saved == null -> _state.update { it.copy(ready = true) }
                    crashed -> _state.update { it.copy(recovering = true, ready = true) }
                    else -> loadSaved()
                }
            } catch (e: CancellationException) {
                bootReady.complete(Unit)
                throw e
            } catch (t: Throwable) {
                bootReady.complete(Unit)
                _state.update { it.copy(ready = true, error = t.message ?: "Failed to start rules engine") }
            }
        }
    }

    private suspend fun loadRulebook(): Rulebook = withContext(Dispatchers.IO) {
        runCatching {
            context.assets.open("generated/rulebook.json").bufferedReader().use {
                EngineJson.decodeFromString<Rulebook>(it.readText())
            }
        }.getOrDefault(Rulebook())
    }

    private suspend fun readSavedGame(): String? = withContext(Dispatchers.IO) {
        if (saveFile.exists()) runCatching { saveFile.readText().takeIf { it.isNotBlank() } }.getOrNull() else null
    }

    private fun loadSaved(closeBattle: Boolean = false) {
        loadJob?.cancel()
        loadJob = scope.launch {
            val data = readSavedGame()
            if (suppressAutoLoad) return@launch
            if (data == null) {
                _state.update { it.copy(ready = true) }
                return@launch
            }
            prefs.edit().putBoolean(KEY_UNFINISHED, true).apply()
            send(jsonObj("kind" to "load", "data" to data)) {
                _state.update { it.copy(recovering = true, ready = true) }
            }
            if (closeBattle) {
                send("kind" to "closeBattle")
            }
        }
    }

    fun launchSettled() {
        prefs.edit().putBoolean(KEY_UNFINISHED, false).apply()
    }

    fun resumeSavedGame() {
        onSoloOpened?.invoke()
        suppressAutoLoad = false
        _state.update { it.copy(recovering = false, ready = false, atHome = false) }
        loadSaved(closeBattle = true)
    }

    fun setSaveAside() {
        loadJob?.cancel()
        scope.launch {
            withContext(saveDispatcher) {
                pendingSave.set(null)
                val bak = File(context.filesDir, "ironTide.save.bak.json")
                if (bak.exists()) bak.delete()
                if (saveFile.exists() && !saveFile.renameTo(bak)) {
                    runCatching { saveFile.copyTo(bak, overwrite = true); saveFile.delete() }
                }
            }
            _state.update { it.copy(recovering = false, soloSaved = false) }
            launchSettled()
        }
    }

    fun goHome() {
        botJob?.cancel()
        _state.update { it.copy(atHome = true) }
    }

    fun resumeSolo() {
        onSoloOpened?.invoke()
        suppressAutoLoad = false
        _state.update { it.copy(atHome = false) }
        val cur = _state.value.game
        if (cur == null || cur.online != null) {
            loadSaved()
        } else {
            scheduleBot()
        }
    }

    fun newGame(
        controllers: Map<String, String>,
        toggles: Map<String, Any>,
        seed: Int = Random.nextInt(1, 1_000_000_000),
    ) {
        onSoloOpened?.invoke()
        loadJob?.cancel()
        _state.update { it.copy(atHome = false, recovering = false) }
        send(
            jsonObj(
                "kind" to "newGame",
                "seed" to seed,
                "controllers" to controllers,
                "toggles" to toggles,
            ),
        )
    }

    fun setAnimatedDice(on: Boolean) {
        prefs.edit().putBoolean(KEY_ANIMATED_DICE, on).apply()
        _state.update { it.copy(animatedDice = on) }
    }

    fun setCpuSummary(on: Boolean) {
        prefs.edit().putBoolean(KEY_CPU_SUMMARY, on).apply()
        _state.update { it.copy(cpuSummary = on) }
        send("kind" to "setCpuSummary", "on" to on)
    }

    fun closeCpuSummary() = send("kind" to "closeCpuSummary")

    /** A CPU summary line: centre the map on its place and select it, without picking units or changing moves. */
    fun showSummaryPlace(loc: String) {
        focusOn(loc)
        send("kind" to "routeSelect", "loc" to loc)
    }

    fun focusOn(loc: String) {
        _state.update { it.copy(focus = FocusRequest(loc, (it.focus?.n ?: 0) + 1)) }
    }

    fun tap(loc: String?) {
        if (loc == null) send("kind" to "tap") else send("kind" to "tap", "loc" to loc)
    }

    fun showToast(message: String) {
        _state.update { it.copy(toast = message) }
        toastJob?.cancel()
        toastJob = scope.launch {
            delay(3200)
            _state.update { it.copy(toast = null) }
        }
    }

    fun send(vararg pairs: Pair<String, Any?>) = send(jsonObj(*pairs))

    fun send(event: JsonObject, onFailed: (() -> Unit)? = null) {
        inFlight += 1
        if (commandQueue.trySend(EngineCommand(event, onFailed)).isFailure) {
            inFlight = (inFlight - 1).coerceAtLeast(0)
        }
    }

    fun openFromOnline(event: JsonObject) {
        suppressAutoLoad = true
        loadJob?.cancel()
        scope.launch {
            bootReady.await()
            _state.update { it.copy(atHome = false, recovering = false, ready = true) }
            send(event)
        }
    }

    private fun scheduleSavePersist(payload: String) {
        pendingSave.set(payload)
        // Always launch: an "isActive" skip races a worker that has just found pendingSave empty and is exiting,
        // which strands this save. saveDispatcher runs one at a time, and a launch that finds nothing pending is a no-op.
        saveJob = scope.launch(saveDispatcher) {
            while (true) {
                val next = pendingSave.getAndSet(null) ?: break
                runCatching {
                    if (next.isEmpty()) {
                        saveFile.delete()
                    } else {
                        val tmp = File(context.filesDir, "ironTide.save.tmp")
                        tmp.writeText(next)
                        if (!tmp.renameTo(saveFile)) {
                            tmp.copyTo(saveFile, overwrite = true)
                            tmp.delete()
                        }
                    }
                }
            }
        }
    }

    private fun apply(vm: ViewModel) {
        inFlight = (inFlight - 1).coerceAtLeast(0)
        vm.finished?.let { profile.add(it); onWarFinished?.invoke() }
        val save = vm.save
        val soloSaved = when {
            save == null -> _state.value.soloSaved
            save.isEmpty() -> {
                scheduleSavePersist("")
                false
            }
            else -> {
                scheduleSavePersist(save)
                true
            }
        }
        _state.update { cur ->
            val nextReplay = if (vm.replay?.replay?.key != cur.replay?.replay?.key) vm.replay else cur.replay
            cur.copy(
                ready = true,
                game = vm.game,
                atHome = if (vm.game == null) true else cur.atHome,
                soloSaved = soloSaved,
                replay = nextReplay,
            )
        }
        vm.toast?.let { showToast(it) }
        vm.game?.online?.let { online ->
            onOnlineSync?.invoke(online)
            if (online.outbox.isNotEmpty()) onOutbox?.invoke(online.gameId, online.outbox)
        }
        advanceWaitJob?.cancel()
        val waitMs = vm.game?.online?.advanceWait?.toLong()
        if (waitMs != null && waitMs > 0L) {
            advanceWaitJob = scope.launch {
                delay(waitMs)
                send("kind" to "refresh")
            }
        }
        scheduleBot()
    }

    private fun scheduleBot() {
        botJob?.cancel()
        val s = _state.value
        val h = s.game?.header ?: return
        if (paused || s.atHome || inFlight > 0 || !h.bot || s.replay != null || h.winner != null) return
        val delayMs = if (h.phase == "combat") 450L else 110L
        botJob = scope.launch {
            delay(delayMs)
            send("kind" to "botStep")
        }
    }

    private fun applyDemo(demo: String, rules: Rules) {
        if (demo == "home" || demo == "playstyle") {
            _state.update { it.copy(ready = true, atHome = true) }
            return
        }
        val controllers = rules.powers.associate { p ->
            p.id to if (demo == "hotseat" || p.id == "J") "human" else "bot"
        }
        newGame(controllers = controllers, toggles = emptyMap(), seed = 1942)
        if (demo == "battle") {
            // Advance Japan's opening turn straight into a live 2D battle (Manchuria -> Russian Far East)
            // so screenshot gates exercise Battle2DView instead of duplicating the solo opening screen.
            send("kind" to "research", "attempts" to 0)
            send("kind" to "endPhase")
            send("kind" to "advanceConfirm")
            send("kind" to "tap", "loc" to "manchu_steppe")
            send("kind" to "selectAll")
            send("kind" to "tap", "loc" to "kamchatka")
            send("kind" to "planConfirm")
            send("kind" to "endPhase")
            send("kind" to "fight", "loc" to "kamchatka", "mode" to "round")
        }
    }

    fun power(id: String): Rules.Power? = _state.value.rules.powers.firstOrNull { it.id == id }
    fun powerColorHex(id: String): String = power(id)?.color ?: "#9a8f6c"
    fun powerName(id: String): String = power(id)?.name ?: "Neutral"

    /**
     * Signed out: the play style worked out from the wars kept on this device (web ProfileCard's local analytics; no
     * percentiles, those need the server). The bridge's `profileAnalytics` query does the figures; null when this bundle
     * has no such query or it fails, and the profile then shows no play style.
     */
    suspend fun deviceAnalytics(lines: List<JsonObject>): com.johntyler.irontide.online.ProfileAnalytics? {
        if (lines.isEmpty()) return null
        val raw = runSuspendCatching { engine.query("profileAnalytics", jsonObj("wars" to lines)) }.getOrNull() ?: return null
        return runCatching { EngineJson.decodeFromString<com.johntyler.irontide.online.ProfileAnalytics>(raw) }.getOrNull()
            ?.takeIf { !it.isEmpty }
    }

    fun close() {
        botJob?.cancel()
        toastJob?.cancel()
        loadJob?.cancel()
        advanceWaitJob?.cancel()
        saveJob?.cancel()
        commandQueue.close()
        profile.close()
        scope.cancel()
        engine.close()
    }

    companion object {
        private const val KEY_UNFINISHED = "launchUnfinished"
        private const val KEY_ANIMATED_DICE = "animatedDice"
        private const val KEY_CPU_SUMMARY = "cpuSummary"
    }
}
