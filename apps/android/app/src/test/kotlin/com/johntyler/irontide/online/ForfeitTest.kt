package com.johntyler.irontide.online

import com.johntyler.irontide.engine.EngineJson
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/**
 * Leave from a running game is a Forfeit, and the profile shows reliability rates (#261). Word for word with the web
 * (apps/web/src/lobbyCopy.ts, idleText.ts) and iOS (LeaveGameTests, AutoLeaveTests).
 */
class ForfeitTest {
    @Test
    fun leaveAndForfeitSayWhatTheWebSays() {
        assertEquals(
            "Your powers go to the CPU (in a lobby, your seat opens up) and the game comes off your list. You stop getting its notifications.",
            OnlineService.LEAVE_NOTE,
        )
        assertEquals(
            "Your powers go to the CPU and the game comes off your list. A forfeit doesn't count as a loss, but it shows in your profile's forfeit rate.",
            OnlineService.FORFEIT_NOTE,
        )
        assertEquals("Leave \"Blitz\"?", OnlineService.leaveTitle("Blitz"))
        assertEquals("Forfeit \"Blitz\"?", OnlineService.forfeitTitle("Blitz"))
        assertEquals("Forfeit \"Blitz\"?", OnlineService.leaveTitle("Blitz", "active"))
        assertEquals("Leave \"Blitz\"?", OnlineService.leaveTitle("Blitz", "lobby"))
        assertEquals("Leave \"Blitz\"?", OnlineService.leaveTitle("Blitz", "finished"))
        assertEquals(OnlineService.FORFEIT_NOTE, OnlineService.leaveMessage("active"))
        assertEquals(OnlineService.LEAVE_NOTE, OnlineService.leaveMessage("finished"))
        assertEquals("Forfeit", OnlineService.leaveWord("active"))
        assertEquals("Leave", OnlineService.leaveWord("lobby"))
        assertEquals("Leave", OnlineService.leaveWord("finished"))
    }

    @Test
    fun rowsInARunningGameSayForfeit() {
        assertEquals("Forfeit", OnlineRow("g", "G", "Your turn", yourTurn = true, isLobby = false, finished = false).leaveWord)
        assertEquals("Leave", OnlineRow("g", "G", "Lobby", yourTurn = false, isLobby = true, finished = false).leaveWord)
        assertEquals("Leave", OnlineRow("g", "G", "Finished", yourTurn = false, isLobby = false, finished = true).leaveWord)
    }

    @Test
    fun reliabilityRatesMatchTheWeb() {
        assertEquals("25% · removed from 1 of 4 online games for not playing", OnlineService.timeoutNote(1, 4))
        assertEquals("0% · removed from 0 of 1 online game for not playing", OnlineService.timeoutNote(0, 1))
        assertEquals("33% · forfeited 1 of 3 online games", OnlineService.forfeitNote(1, 3))
        // JS Math.round rounds .5 up (kotlin.math.round would give 12)
        assertEquals("13% · forfeited 1 of 8 online games", OnlineService.forfeitNote(1, 8))
        assertEquals("0% · forfeited 0 of 0 online games", OnlineService.forfeitNote(0, 0))
        assertEquals("67% · used a grace period in 2 of 3 online games", OnlineService.graceNote(2, 3))
        assertEquals("100% · used a grace period in 1 of 1 online game", OnlineService.graceNote(1, 1))
    }

    @Test
    fun decodesTheProfilesReliability() {
        val r = EngineJson.decodeFromString<Reliability>("""{"games":5,"forfeits":1,"timeouts":2,"graced":3,"turnMinutes":null}""")
        assertEquals(Reliability(games = 5, forfeits = 1, timeouts = 2, graced = 3), r)
        assertNull(r.turnMinutes)
        assertEquals(42.5, EngineJson.decodeFromString<Reliability>("""{"games":1,"forfeits":0,"timeouts":0,"graced":0,"turnMinutes":42.5}""").turnMinutes)
    }
}
