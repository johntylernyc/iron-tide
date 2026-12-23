package com.johntyler.irontide.online

import com.johntyler.irontide.engine.EngineJson
import com.johntyler.irontide.engine.TestAssetPaths
import com.johntyler.irontide.engine.jsonObj
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.Serializable
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.time.Duration.Companion.seconds

/**
 * The profile's play style on Android (#261): the shared analytics decode as the server and the bridge send them
 * (fixture made by packages/warbook profileAnalytics from five bot wars as Germany, as web playstyle.test.tsx does), and
 * the words match web charts.tsx / idleText.ts, word for word.
 */
class PlayStyleTest {
    @Serializable
    private data class Fixture(val full: ProfileAnalytics, val early: ProfileAnalytics)

    private val fixture: Fixture by lazy {
        val text = checkNotNull(javaClass.classLoader?.getResource("profile-analytics.json")).readText()
        EngineJson.decodeFromString(Fixture.serializer(), text)
    }

    @Test
    fun decodesTheSharedAnalytics() {
        val full = fixture.full
        assertEquals(setOf("all", "Axis", "G"), full.online.keys)
        val v = checkNotNull(full.online["all"])
        val a = v.analytics
        assertEquals(5, a.wars)
        assertEquals(a.wins + a.losses + a.draws, a.wars)
        assertEquals(PlayStyleText.METRICS.map { it.first }.toSet(), a.metrics.keys)
        assertTrue(a.incomeCurve.size >= 2)
        assertEquals(5, a.powers.size)
        assertTrue(a.fights.isNotEmpty())
        assertTrue(PlayStyleText.hasPercentiles(v.percentiles))
        assertTrue(v.report.isNotEmpty())
        assertTrue(v.report.all { it.contains("percentile among") })
        assertNotNull(PlayStyleText.intervalLine(a))
        assertTrue(PlayStyleText.intervalLine(a)!!.startsWith("true win rate most likely "))
        // before 5 online wars there are no percentiles, so the values show as tiles under the qualify note
        val early = checkNotNull(fixture.early.online["all"])
        assertTrue(early.percentiles.isEmpty())
        assertFalse(PlayStyleText.hasPercentiles(early.percentiles))
        assertEquals("Percentiles appear after 5 online wars in this view.", PlayStyleText.qualifyNote())
    }

    @Test
    fun decodesAnotherPlayersProfile() {
        val raw = """{"player":{"name":"Bo","handle":"bo","avatar":"anchor"},"summary":{"total":{"wins":3,"losses":2,"draws":0},
            "byTeam":{"Axis":{"wins":3,"losses":2,"draws":0},"Allies":{"wins":0,"losses":0,"draws":0}},"byPower":{},"recent":[]},
            "reliability":{"games":6,"forfeits":1,"timeouts":0,"graced":2,"turnMinutes":42.4},"analytics":{"online":{},"all":{}}}"""
        val p = EngineJson.decodeFromString(PlayerProfile.serializer(), raw)
        assertEquals("Bo", p.player.name)
        assertEquals(3, p.summary.byTeam["Axis"]?.wins)
        assertEquals(42.4, p.reliability.turnMinutes!!, 0.0)
        assertTrue(p.analytics.isEmpty)
        assertEquals("This profile isn't available.", PlayStyleText.PLAYER_GONE)
        assertEquals("Online games only.", PlayStyleText.ONLINE_ONLY)
    }

    @Test
    fun wordsEachMetricLikeTheWeb() {
        assertEquals("55%", PlayStyleText.metricText("winRate", 0.55))
        assertEquals("+2.4", PlayStyleText.metricText("luck", 2.4))
        assertEquals("+1", PlayStyleText.metricText("luck", 1.0))
        assertEquals("-0.5", PlayStyleText.metricText("luck", -0.5))
        assertEquals("1.23", PlayStyleText.metricText("exchange", 1.234))
        assertEquals("104", PlayStyleText.metricText("incomeIndex", 104.0))
        assertEquals("1.4", PlayStyleText.metricText("aggression", 1.4))
        assertEquals("–", PlayStyleText.metricText("aggression", null))
        assertEquals("5 wars · 3–2", PlayStyleText.recordLine(Analytics(wars = 5, wins = 3, losses = 2)))
        assertEquals("1 war · 0–0–1", PlayStyleText.recordLine(Analytics(wars = 1, draws = 1)))
        assertNull(PlayStyleText.intervalLine(Analytics(wars = 2, wins = 1, losses = 1, winLow = 0.1, winHigh = 0.9)))
        assertEquals("Overall", PlayStyleText.scopeName("all") { it })
        assertEquals("Axis", PlayStyleText.scopeName("Axis") { it })
        assertEquals("Germany", PlayStyleText.scopeName("G") { if (it == "G") "Germany" else it })
    }

    @Test
    fun coloursPercentilesLowToHigh() {
        assertEquals("rgb(59,111,182)", PlayStyleText.pctCss(0.0))
        assertEquals("rgb(200,72,58)", PlayStyleText.pctCss(100.0))
        assertEquals("rgb(154,143,108)", PlayStyleText.pctCss(50.0))
        assertEquals("rgb(59,111,182)", PlayStyleText.pctCss(-5.0))
    }

    @Test
    fun turnTimeWording() {
        assertEquals("under a minute a turn", OnlineService.turnTimeNote(0.4))
        assertEquals("about 1 minute a turn", OnlineService.turnTimeNote(1.0))
        assertEquals("about 42 minutes a turn", OnlineService.turnTimeNote(42.4))
        assertEquals("about 2.5 hours a turn", OnlineService.turnTimeNote(150.0))
    }

    @Test
    fun gracePeriodWordingMatchesTheWeb() {
        assertEquals("Grace period: play by Mon 10:00, or the CPU takes over your seat.", OnlineService.timerNote("Mon 10:00", holds = true, grace = true))
        assertEquals("Your turn times out at Mon 10:00.", OnlineService.timerNote("Mon 10:00", holds = true, grace = false))
        assertEquals("Grace period: this turn runs out at Mon 10:00.", OnlineService.timerNote("Mon 10:00", holds = false, grace = true))
        assertEquals("This turn times out at Mon 10:00.", OnlineService.timerNote("Mon 10:00", holds = false, grace = false))
        assertNull(OnlineService.strikesNote(0, 2))
        assertEquals("Grace periods used in this game: 1 of 2. After that, a timeout removes you.", OnlineService.strikesNote(1, 2))
        assertEquals("You have used all 2 grace periods in this game: the next timeout removes you.", OnlineService.strikesNote(2, 2))
    }

    /** Signed out, the bridge works the figures out; a bundle without the query answers null, never a game view. */
    @Test
    fun bridgeQueryAnswersOrSaysItCant() = runTest(timeout = 60.seconds) {
        val supported = java.io.File(TestAssetPaths.assetsDir, "engine.js").readText().contains("\"profileAnalytics\"")
        TestAssetPaths.createHost().use { engine ->
            val raw = engine.query("profileAnalytics", jsonObj("wars" to emptyList<Any>()))
            if (!supported) {
                assertNull(raw)
            } else {
                val a = EngineJson.decodeFromString(ProfileAnalytics.serializer(), checkNotNull(raw))
                assertTrue(raw.contains("\"online\""))
                assertTrue(a.isEmpty)
            }
        }
    }
}
