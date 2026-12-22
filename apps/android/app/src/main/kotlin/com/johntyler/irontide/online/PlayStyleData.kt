package com.johntyler.irontide.online

import com.johntyler.irontide.ui.theme.Tokens
import kotlinx.serialization.Serializable
import java.util.Locale
import kotlin.math.abs
import kotlin.math.floor

// The profile's play-style analytics (#261), as the server (GET /me/profile, GET /players/:id/profile) and the bridge
// (`profileAnalytics`, signed out) send them: packages/warbook analytics.ts ProfileAnalytics, key for key. The app only
// draws these figures (ui/screens/PlayStyle.kt); the words below match web charts.tsx / PlayStyle.tsx, word for word.

@Serializable
data class Spend(val land: Double = 0.0, val air: Double = 0.0, val sea: Double = 0.0, val research: Double = 0.0, val facilities: Double = 0.0) {
    operator fun get(key: String): Double = when (key) {
        "land" -> land; "air" -> air; "sea" -> sea; "research" -> research; "facilities" -> facilities; else -> 0.0
    }
}

@Serializable
data class PowerRow(val power: String, val wars: Int = 0, val wins: Int = 0, val winRate: Double? = null)

@Serializable
data class FightSpot(val loc: String, val attacks: Int = 0, val defenses: Int = 0, val won: Int = 0, val lost: Int = 0)

@Serializable
data class Analytics(
    val scope: String = "all",
    val wars: Int = 0,
    val wins: Int = 0,
    val losses: Int = 0,
    val draws: Int = 0,
    /** Wilson 95% interval around the win rate (null with no wars). */
    val winLow: Double? = null,
    val winHigh: Double? = null,
    val metrics: Map<String, Double?> = emptyMap(),
    val incomeCurve: List<Double> = emptyList(),
    val baselineCurve: List<Double>? = null,
    val spendMix: Spend = Spend(),
    val powers: List<PowerRow> = emptyList(),
    val fights: List<FightSpot> = emptyList(),
    val firstCapitalRound: Double? = null,
    val comebacks: Int = 0,
    val closeWars: Int = 0,
    val closeWins: Int = 0,
)

/** One scope's view: its figures, their percentiles (empty before the player qualifies), the scouting report and story. */
@Serializable
data class ScopeView(
    val analytics: Analytics,
    val percentiles: Map<String, Double?> = emptyMap(),
    val report: List<String> = emptyList(),
    val story: String = "",
)

/** `online`: online wars only; `all`: every war (the player's own profile; another player's has `all` empty). */
@Serializable
data class ProfileAnalytics(
    val online: Map<String, ScopeView> = emptyMap(),
    val all: Map<String, ScopeView> = emptyMap(),
) {
    fun source(s: String): Map<String, ScopeView> = if (s == "online") online else all
    val isEmpty: Boolean get() = online.isEmpty() && all.isEmpty()
}

@Serializable
data class Record3Dto(val wins: Int = 0, val losses: Int = 0, val draws: Int = 0)

@Serializable
data class ProfileSummaryDto(val total: Record3Dto = Record3Dto(), val byTeam: Map<String, Record3Dto> = emptyMap())

@Serializable
data class PlayerInfo(val name: String = "Player", val handle: String = "", val avatar: String = "anchor")

/** Another player's profile (GET /players/:ref/profile): online record, reliability rates and online play style. */
@Serializable
data class PlayerProfile(
    val player: PlayerInfo = PlayerInfo(),
    val summary: ProfileSummaryDto = ProfileSummaryDto(),
    val reliability: Reliability = Reliability(),
    val analytics: ProfileAnalytics = ProfileAnalytics(),
)

object PlayStyleText {
    /** What a play-style panel says before any war (warbook NO_WARS_NOTE). */
    const val NO_WARS_NOTE = "Finish a war and your play style appears here."
    /** A player qualifies for a scope's percentiles with this many online wars in it (warbook QUALIFY_WARS). */
    const val QUALIFY_WARS = 5
    fun qualifyNote(n: Int = QUALIFY_WARS): String = "Percentiles appear after $n online wars in this view."
    /** What the player sheet says when the profile can't be shown (web PLAYER_GONE). */
    const val PLAYER_GONE = "This profile isn't available."
    const val ONLINE_ONLY = "Online games only."

    /** The headline metrics, in the order the percentile panel shows them (warbook METRICS). */
    val METRICS: List<Pair<String, String>> = listOf(
        "winRate" to "Win rate",
        "incomeIndex" to "Income+",
        "exchange" to "Exchange ratio",
        "aggression" to "Attacks per turn",
        "attackWin" to "Attack win %",
        "defenseWin" to "Defence win %",
        "luck" to "Dice luck",
        "capitals" to "Capitals per war",
    )
    /** Online / All games (web SOURCE_LABEL). */
    val SOURCES: List<Pair<String, String>> = listOf("online" to "Online", "all" to "All games")
    /** Spending legend, in order (web charts.tsx SPEND). */
    val SPEND: List<Pair<String, String>> = listOf("land" to "Land", "air" to "Air", "sea" to "Sea", "research" to "Research", "facilities" to "Facilities")

    /** Every scope in the switch's order (warbook SCOPES): Overall, Axis, Allies, then each power. */
    fun scopes(powerIds: List<String>): List<String> = listOf("all", "Axis", "Allies") + powerIds
    fun scopeName(scope: String, powerName: (String) -> String): String = when (scope) {
        "all" -> "Overall"
        "Axis", "Allies" -> scope
        else -> powerName(scope)
    }

    /** JS Math.round: halves round up. */
    fun jsRound(v: Double): Long = floor(v + 0.5).toLong()

    /** A number as JS String(v) writes it: no ".0" on whole numbers. */
    fun jsNum(v: Double): String =
        if (v == floor(v) && abs(v) < 1e15) v.toLong().toString() else v.toString()

    /** How a metric's value reads under its bar (web charts.tsx metricText). */
    fun metricText(key: String, v: Double?): String {
        if (v == null) return "–"
        return when (key) {
            "winRate", "attackWin", "defenseWin" -> "${jsRound(v * 100)}%"
            "incomeIndex" -> jsNum(v)
            "luck" -> "${if (v > 0) "+" else ""}${jsNum(v)}"
            "exchange" -> String.format(Locale.US, "%.2f", v)
            else -> String.format(Locale.US, "%.1f", v)
        }
    }

    /** The war count and record line, then the Wilson interval from 3 wars (web PlayStyle.tsx .precord). */
    fun recordLine(a: Analytics): String =
        "${a.wars} war${if (a.wars == 1) "" else "s"} · ${a.wins}–${a.losses}${if (a.draws > 0) "–${a.draws}" else ""}"
    fun intervalLine(a: Analytics): String? =
        if (a.winLow != null && a.winHigh != null && a.wars >= 3) "true win rate most likely ${jsRound(a.winLow * 100)}–${jsRound(a.winHigh * 100)}%" else null

    private fun rgb(hex: String): IntArray = intArrayOf(1, 3, 5).map { hex.substring(it, it + 2).toInt(16) }.toIntArray()
    /** Blue (low) through grey to red (high): the percentile's colour as r, g, b (web pctColor; tokens pctLow, pctMid, pctHigh). */
    fun pctRgb(p: Double): IntArray {
        val t = p.coerceIn(0.0, 100.0) / 100
        val lo = rgb(Tokens.pctLow); val mid = rgb(Tokens.pctMid); val hi = rgb(Tokens.pctHigh)
        val (a, b, u) = if (t < 0.5) Triple(lo, mid, t * 2) else Triple(mid, hi, (t - 0.5) * 2)
        return IntArray(3) { i -> jsRound(a[i] + (b[i] - a[i]) * u).toInt() }
    }
    fun pctCss(p: Double): String = pctRgb(p).joinToString(",", "rgb(", ")")

    /** Any percentile to draw; without one the panel shows the values alone, as tiles (web PercentileBars). */
    fun hasPercentiles(pct: Map<String, Double?>): Boolean = pct.values.any { it != null }
}
