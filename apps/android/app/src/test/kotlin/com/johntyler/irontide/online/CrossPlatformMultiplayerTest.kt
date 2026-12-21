package com.johntyler.irontide.online

import com.johntyler.irontide.engine.EngineHost
import com.johntyler.irontide.engine.EngineJson
import com.johntyler.irontide.engine.TestAssetPaths
import com.johntyler.irontide.engine.jsonObj
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test

/**
 * Integration test against a local `apps/server` (`IRONTIDE_TEST_SERVER_URL` / `IRONTIDE_TEST_DB_URL`).
 * Skips when no local server is running. Covers email-code sign-in, lobbies, `/ws` updates,
 * bridge outbox/ack sync, private team chat, idempotent retries, undo, turn handoff, and FCM device registration.
 */
class CrossPlatformMultiplayerTest {

    private fun readEmailCodeFromDb(dbUrl: String, email: String): String? {
        val proc = runCatching {
            ProcessBuilder(
                "psql",
                dbUrl,
                "-Atc",
                "select subject from outbox where to_email = '$email' order by id desc limit 1",
            ).redirectErrorStream(true).start()
        }.getOrNull() ?: return null
        val out = proc.inputStream.bufferedReader().use { it.readText() }.trim()
        if (proc.waitFor() != 0) return null
        return Regex("\\b(\\d{6})\\b").find(out)?.groupValues?.get(1)
    }

    private suspend fun signInWithEmailCode(client: ServerClient, dbUrl: String, email: String, name: String, requireServer: Boolean) {
        client.startEmailSignIn(email)
        val code = readEmailCodeFromDb(dbUrl, email)
        if (requireServer) {
            assertNotNull("Expected email sign-in code in local outbox DB ($dbUrl)", code)
        } else {
            assumeTrue("Could not read email sign-in code from local outbox DB ($dbUrl); skipping", code != null)
        }
        val auth = client.verifyEmailCode(email, code!!)
        client.token = auth.effectiveAccessToken
        client.refreshToken = auth.refreshToken
        client.updateMe(name = name)
    }

    private suspend fun syncToBridge(engine: EngineHost, env: ServerGameEnvelope, ack: Int = 0) = engine.send(
        jsonObj("kind" to "serverView", "view" to env.raw, "ack" to ack),
    )

    @Test
    fun androidAndIosPlayCrossPlatformMatchAgainstLocalServer() = runBlocking {
        withTimeout(30_000) {
            runCrossPlatformMatch()
        }
    }

    private suspend fun runCrossPlatformMatch() = coroutineScope {
        val envServerUrl = System.getenv("IRONTIDE_TEST_SERVER_URL")
        val requireServer = !envServerUrl.isNullOrBlank() || System.getenv("CI").equals("true", ignoreCase = true)
        val url = envServerUrl ?: "http://127.0.0.1:3001"
        val dbUrl = System.getenv("IRONTIDE_TEST_DB_URL") ?: "postgres://game:game@localhost:5432/game_dev"
        val probe = ServerClient(url)
        if (requireServer) {
            assertTrue("Expected Iron Tide server at $url to be healthy", probe.health())
        } else {
            assumeTrue("Local Iron Tide server not running at $url; skipping live server test", probe.health())
        }

        val suffix = System.currentTimeMillis()
        val iosApi = ServerClient(url, deviceLabel = "iOS-Test")
        val androidApi = ServerClient(url, deviceLabel = "Android-Test")
        signInWithEmailCode(iosApi, dbUrl, "ios-$suffix@test.local", "iOS-Commander", requireServer)
        signInWithEmailCode(androidApi, dbUrl, "android-$suffix@test.local", "Android-Commander", requireServer)

        // Verify 0.3.3 version gate: older client version gets 426 on /games; Android's version succeeds.
        val staleApi = ServerClient(url, token = androidApi.token, appVersion = "0.3.2")
        val staleError = runCatching { staleApi.listGames() }.exceptionOrNull() as? ServerApiException
        assertEquals(426, staleError?.status)

        // Verify 0.3.1 three-way turn email preference round-trip.
        val updatedUser = androidApi.updateMe(emailTurns = "always")
        assertEquals("always", updatedUser.effectiveEmailTurns)
        assertEquals("fallback", androidApi.updateMe(emailTurns = "fallback").effectiveEmailTurns)

        // iOS creates a 2-player group lobby (plays Allies: UK, US, Russia)
        val created = iosApi.createLobby(
            name = "Cross-platform test war",
            players = 2,
            hostGroup = 0,
            turnHours = 24.0,
            toggles = mapOf("research" to false),
        )
        assertTrue(created.inviteCode.isNotBlank())

        // Android joins using the invite code -> auto-starts as Axis (Japan, Germany)
        val joined = androidApi.joinLobbyByCode(created.inviteCode)
        assertEquals(created.id, joined.id)
        assertTrue("2-player lobby should auto-start when second player joins", joined.started)

        // Open a real WebSocket (/ws) on iOS subscribed to the game and verify live push delivery
        val wsPushedVersion = CompletableDeferred<Int?>()
        val iosWs = RealtimeSocket(
            baseUrlProvider = { url },
            tokenProvider = { iosApi.token },
            onGameUpdate = { gid, ver -> if (gid == created.id && !wsPushedVersion.isCompleted) wsPushedVersion.complete(ver) },
            onUserEvent = {},
        )
        iosWs.subscribe(created.id)
        val wsJob = launch(Dispatchers.IO) { iosWs.runLoop() }

        try {
            var waitMs = 0
            while (!iosWs.isConnected && waitMs < 4000) {
                delay(50)
                waitMs += 50
            }
            assertTrue("WebSocket /ws should connect and authenticate", iosWs.isConnected)

            TestAssetPaths.createHost().use { iosEngine ->
                TestAssetPaths.createHost().use { androidEngine ->
                    var iosEnv = iosApi.getGameEnvelope(created.id)
                    var androidEnv = androidApi.getGameEnvelope(created.id)

                    var iosView = syncToBridge(iosEngine, iosEnv)
                    var androidView = syncToBridge(androidEngine, androidEnv)

                    // Japan moves first (Axis = Android)
                    assertEquals("J", androidView.game?.header?.active)
                    assertEquals(true, androidView.game?.online?.holdsTurn)
                    assertEquals(false, iosView.game?.online?.holdsTurn)
                    val roster = androidView.game!!.online!!.roster.associateBy { it.power }
                    assertTrue(
                        "Expected Japan roster entry for Android-Commander, got ${roster["J"]?.player}",
                        roster["J"]?.player?.startsWith("Android-Commander") == true,
                    )
                    assertTrue(
                        "Expected UK roster entry for iOS-Commander, got ${roster["B"]?.player}",
                        roster["B"]?.player?.startsWith("iOS-Commander") == true,
                    )

                    // iOS (waiting) sends a private Allies-only chat message off-turn via shared bridge outbox
                    val chatVm = iosEngine.send("kind" to "chatSend", "channel" to "team", "text" to "Secret Allies plan")
                    val chatOut = chatVm.game!!.online!!.outbox.single()
                    iosEnv = iosApi.sendActionEnvelope(
                        created.id,
                        chatOut.action?.let { EngineJson.parseToJsonElement(it) } ?: JsonNull,
                        requestId = chatOut.requestId,
                    )
                    iosView = syncToBridge(iosEngine, iosEnv, ack = chatOut.seq)
                    assertTrue(iosView.game!!.chat.messages.any { it.text == "Secret Allies plan" })
                    assertTrue(iosView.game.online!!.outbox.isEmpty())

                    // Android refreshes and MUST NOT see Allies' private team chat
                    androidEnv = androidApi.getGameEnvelope(created.id)
                    androidView = syncToBridge(androidEngine, androidEnv)
                    assertFalse(androidView.game!!.chat.messages.any { it.text == "Secret Allies plan" })

                    // Retrying an action with the same requestId is idempotent.
                    val buyVm = androidEngine.send("kind" to "buy", "unit" to "infantry")
                    val buyOut = buyVm.game!!.online!!.outbox.single()
                    val buyAction = EngineJson.parseToJsonElement(requireNotNull(buyOut.action))
                    androidEnv = androidApi.sendActionEnvelope(created.id, buyAction, requestId = buyOut.requestId)
                    val retryEnv = androidApi.sendActionEnvelope(created.id, buyAction, requestId = buyOut.requestId)
                    assertEquals(androidEnv.detail.version, retryEnv.detail.version)
                    androidView = syncToBridge(androidEngine, retryEnv, ack = buyOut.seq)
                    assertEquals(1, androidView.game?.panel?.shop?.reserve)
                    assertEquals(true, androidView.game?.header?.canUndo)

                    // Verify WebSocket delivered a game update to the other client.
                    val pushedVer = withTimeout(5_000) { wsPushedVersion.await() }
                    assertTrue("Expected WebSocket game version push", pushedVer == null || pushedVer >= 1)

                    // Android undoes through the bridge -> server confirms reserve back to 0 (idempotent requestId)
                    val undoVm = androidEngine.send("kind" to "undo")
                    val undoOut = undoVm.game!!.online!!.outbox.single()
                    assertEquals("undo", undoOut.kind)
                    androidEnv = androidApi.undoEnvelope(created.id, requestId = undoOut.requestId, diary = androidView.game?.online?.diary)
                    androidView = syncToBridge(androidEngine, androidEnv, ack = undoOut.seq)
                    assertEquals(0, androidView.game?.panel?.shop?.reserve)

                    // Verify 0.3.3 facility buy/unbuy in purchase phase through the bridge outbox.
                    val facBuyVm = androidEngine.send("kind" to "buyFacility")
                    val facBuyOut = facBuyVm.game!!.online!!.outbox.single()
                    androidEnv = androidApi.sendActionEnvelope(
                        created.id,
                        EngineJson.parseToJsonElement(requireNotNull(facBuyOut.action)),
                        requestId = facBuyOut.requestId,
                        diary = androidView.game?.online?.diary,
                    )
                    androidView = syncToBridge(androidEngine, androidEnv, ack = facBuyOut.seq)
                    assertEquals(1, androidView.game?.panel?.shop?.facilityCount)
                    val facUnbuyVm = androidEngine.send("kind" to "unbuyFacility")
                    val facUnbuyOut = facUnbuyVm.game!!.online!!.outbox.single()
                    androidEnv = androidApi.sendActionEnvelope(
                        created.id,
                        EngineJson.parseToJsonElement(requireNotNull(facUnbuyOut.action)),
                        requestId = facUnbuyOut.requestId,
                        diary = androidView.game?.online?.diary,
                    )
                    androidView = syncToBridge(androidEngine, androidEnv, ack = facUnbuyOut.seq)
                    assertEquals(0, androidView.game?.panel?.shop?.facilityCount)

                    // Advance Japan to combat_move, issue a planned move, then cancel it online via POST /games/:id/cancel.
                    var guard = 0
                    while (androidView.game?.header?.active == "J" && androidView.game.header.phase != "combat_move" && guard++ < 6) {
                        val waitMs = androidView.game.online?.advanceWait?.toLong() ?: 0L
                        if (waitMs > 0L) delay(waitMs + 50L)
                        var step = androidEngine.send("kind" to "endPhase")
                        if (step.game?.panel?.advanceAsk != null) step = androidEngine.send("kind" to "advanceConfirm")
                        for (item in step.game?.online?.outbox.orEmpty()) {
                            androidEnv = androidApi.sendActionEnvelope(
                                created.id,
                                item.action?.let { EngineJson.parseToJsonElement(it) } ?: JsonNull,
                                requestId = item.requestId,
                                expect = item.expect?.let { EngineJson.parseToJsonElement(it) },
                                diary = androidView.game?.online?.diary,
                            )
                            androidView = syncToBridge(androidEngine, androidEnv, ack = item.seq)
                        }
                    }
                    assertEquals("combat_move", androidView.game?.header?.phase)
                    val firstStop = androidView.game?.route?.stops?.firstOrNull()
                    assertNotNull("Expected at least one movable stop in combat_move", firstStop)
                    val pickedVm = androidEngine.send("kind" to "routeSelect", "loc" to firstStop!!.id)
                    val movableRow = pickedVm.game?.panel?.location?.rows?.firstOrNull { it.movable }
                    assertNotNull("Expected a movable unit row", movableRow)
                    val bumpedVm = androidEngine.send("kind" to "bump", "key" to movableRow!!.key, "delta" to 1)
                    val firstDest = bumpedVm.game?.route?.dest?.firstOrNull { !it.attack } ?: bumpedVm.game?.route?.dest?.firstOrNull()
                    if (firstDest != null) {
                        var movedVm = androidEngine.send("kind" to "tap", "loc" to firstDest.id)
                        if (movedVm.game?.panel?.plan != null) movedVm = androidEngine.send("kind" to "planConfirm")
                        for (item in movedVm.game?.online?.outbox.orEmpty()) {
                            androidEnv = androidApi.sendActionEnvelope(
                                created.id,
                                item.action?.let { EngineJson.parseToJsonElement(it) } ?: JsonNull,
                                requestId = item.requestId,
                                diary = androidView.game?.online?.diary,
                            )
                            androidView = syncToBridge(androidEngine, androidEnv, ack = item.seq)
                        }
                        val order = androidView.game?.panel?.moves?.firstOrNull()
                        assertNotNull("Expected server-backed planned order in view", order)
                        val cancelVm = androidEngine.send("kind" to "cancelOrder", "index" to order!!.index)
                        val cancelOut = cancelVm.game!!.online!!.outbox.single()
                        assertEquals("cancel", cancelOut.kind)
                        val indices = EngineJson.parseToJsonElement(requireNotNull(cancelOut.cancel)).jsonArray.mapNotNull { it.jsonPrimitive.intOrNull }
                        androidEnv = androidApi.cancelOrdersEnvelope(created.id, indices, requestId = cancelOut.requestId, diary = androidView.game.online?.diary)
                        androidView = syncToBridge(androidEngine, androidEnv, ack = cancelOut.seq)
                        assertTrue("Planned order should be cancelled online", androidView.game?.panel?.moves.orEmpty().isEmpty())
                    }

                    // End Japan's turn and hand off to UK (respecting the bridge's double-tap advanceWait hold).
                    guard = 0
                    while (androidView.game?.header?.active == "J" && guard++ < 10) {
                        val waitMs = androidView.game.online?.advanceWait?.toLong() ?: 0L
                        if (waitMs > 0L) delay(waitMs + 50L)
                        var step = androidEngine.send("kind" to "endPhase")
                        if (step.game?.panel?.advanceAsk != null) {
                            step = androidEngine.send("kind" to "advanceConfirm")
                        }
                        for (item in step.game?.online?.outbox.orEmpty()) {
                            androidEnv = androidApi.sendActionEnvelope(
                                created.id,
                                item.action?.let { EngineJson.parseToJsonElement(it) } ?: JsonNull,
                                requestId = item.requestId,
                                expect = item.expect?.let { EngineJson.parseToJsonElement(it) },
                                diary = androidView.game?.online?.diary,
                            )
                            androidView = syncToBridge(androidEngine, androidEnv, ack = item.seq)
                        }
                    }
                    assertEquals("B", androidView.game?.header?.active)
                    assertEquals(false, androidView.game?.online?.holdsTurn)

                    // Confirm the second client now holds the turn as UK (with diary claim).
                    iosEnv = iosApi.getGameEnvelope(created.id, diary = iosView.game.online.diary)
                    iosView = syncToBridge(iosEngine, iosEnv)
                    assertEquals("B", iosView.game?.header?.active)
                    assertEquals(true, iosView.game?.online?.holdsTurn)
                    assertNotNull(iosView.game?.online?.deadline)

                    // Verify 0.3.2 leave: when the last human leaves a running game, it comes off their list and finishes with no deadline.
                    iosApi.leaveGame(created.id)
                    androidApi.leaveGame(created.id)
                    assertTrue(androidApi.listGames().none { it.id == created.id })
                    val dbStatus = ProcessBuilder(
                        "psql",
                        dbUrl,
                        "-Atc",
                        "select status || '|' || coalesce(turn_deadline::text, 'null') from games where id = '${created.id}'",
                    ).redirectErrorStream(true).start().let { p ->
                        val out = p.inputStream.bufferedReader().use { it.readText() }.trim()
                        if (p.waitFor() == 0) out else null
                    }
                    assertEquals("finished|null", dbStatus)

                    // Register and unregister an FCM device token.
                    val fcmToken = "cXyZ_0123456789AbCdEf:APA91b" + "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_".repeat(3) + "End99"
                    assertTrue(fcmToken.length > 140)
                    androidApi.registerDevice(fcmToken)
                    androidApi.unregisterDevice(fcmToken)
                }
            }
        } finally {
            wsJob.cancelAndJoin()
            iosWs.close()
        }
    }
}
