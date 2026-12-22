package com.johntyler.irontide.ui.screens

// The profile's play-style panel and charts (#261): a scope switch (Overall, Axis, Allies, one power) and Online / All,
// then the scouting report and the charts, hand-drawn on Compose Canvas (no chart library). Figures come from the shared
// analytics (packages/warbook analytics.ts) through the server or the bridge; this file only draws them. Same panels,
// order and words as web PlayStyle.tsx / charts.tsx and iOS PlayStyleView.

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min
import androidx.compose.ui.unit.sp
import com.johntyler.irontide.engine.Rules
import com.johntyler.irontide.map.MapData
import com.johntyler.irontide.online.Analytics
import com.johntyler.irontide.online.PlayStyleText
import com.johntyler.irontide.online.ProfileAnalytics
import com.johntyler.irontide.online.Spend
import com.johntyler.irontide.ui.theme.IronTheme
import com.johntyler.irontide.ui.theme.Tokens
import com.johntyler.irontide.ui.theme.parseHexColor
import kotlin.math.floor
import kotlin.math.max

/** The percentile's colour, blue (low) through grey to red (high): tokens pctLow, pctMid, pctHigh. */
fun pctColor(p: Double): Color = PlayStyleText.pctRgb(p).let { Color(it[0], it[1], it[2]) }

private val warnColor = parseHexColor(Tokens.warn)

/** One chip of the scope or source switch: brass when on, like the web's `.pscopes button.on`. */
@Composable
private fun Chip(label: String, on: Boolean, enabled: Boolean = true, onClick: () -> Unit) {
    val shape = RoundedCornerShape(999.dp)
    Text(
        label,
        fontSize = 11.sp,
        fontWeight = if (on) FontWeight.SemiBold else FontWeight.Normal,
        color = if (on) IronTheme.paperInk else if (enabled) IronTheme.text else IronTheme.faint,
        modifier = Modifier
            .heightIn(min = 32.dp)
            .clip(shape)
            .background(if (on) IronTheme.brass else IronTheme.ink3)
            .border(1.dp, if (on) IronTheme.brass else IronTheme.line, shape)
            .clickable(enabled = enabled, onClick = onClick)
            .semantics { selected = on; role = Role.Button }
            .padding(horizontal = 10.dp, vertical = 7.dp),
    )
}

@Composable
private fun Caption(text: String) {
    Text(text.uppercase(), fontSize = 10.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 0.8.sp, color = IronTheme.dim)
}

@Composable
private fun LegendSwatch(color: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Box(Modifier.size(10.dp).clip(RoundedCornerShape(2.dp)).background(color))
        Text(label, fontSize = 11.sp, color = IronTheme.dim)
    }
}

/**
 * The play-style panel. `own`: your own profile (Online / All switch, "You", "Where you fight"); another player's has
 * online wars only. `compact`: the folded cover screen and small cards, with tighter type.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PlayStyle(data: ProfileAnalytics, rules: Rules, own: Boolean = true, compact: Boolean = false) {
    var source by rememberSaveable(own) { mutableStateOf(if (own) "all" else "online") }
    var scope by rememberSaveable { mutableStateOf("all") }
    val views = data.source(source)
    val v = views[scope] ?: views["all"]
    if (v == null) {
        Text(PlayStyleText.NO_WARS_NOTE, fontSize = 11.5.sp, color = IronTheme.dim)
        return
    }
    val powerName = { id: String -> rules.powers.firstOrNull { it.id == id }?.name ?: id }
    val powerIds = rules.powers.map { it.id }.ifEmpty { v.analytics.powers.map { it.power } }
    val scopes = PlayStyleText.scopes(powerIds).filter { views[it] != null }
    val a = v.analytics
    val shown = if (views[scope] != null) scope else "all"

    Column(verticalArrangement = Arrangement.spacedBy(if (compact) 6.dp else 8.dp), modifier = Modifier.fillMaxWidth()) {
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(4.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
            modifier = Modifier.semantics { contentDescription = "Show" },
        ) {
            for (s in scopes) Chip(PlayStyleText.scopeName(s, powerName), on = s == shown) { scope = s }
        }
        if (own) {
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(4.dp),
                modifier = Modifier.semantics { contentDescription = "Games" },
            ) {
                for ((s, label) in PlayStyleText.SOURCES) {
                    Chip(label, on = s == source, enabled = data.source(s).isNotEmpty()) { source = s }
                }
            }
        }
        val interval = PlayStyleText.intervalLine(a)
        Text(
            buildAnnotatedString {
                append(PlayStyleText.recordLine(a))
                if (interval != null) withStyle(SpanStyle(color = IronTheme.dim, fontSize = 11.sp)) { append(" · $interval") }
            },
            fontSize = 12.5.sp,
            color = IronTheme.text,
        )
        if (v.report.isNotEmpty()) {
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                for (r in v.report) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("•", fontSize = 13.sp, color = IronTheme.dim)
                        Text(r, fontFamily = FontFamily.Serif, fontStyle = FontStyle.Italic, fontSize = 13.sp, color = IronTheme.text)
                    }
                }
            }
        }
        if (v.percentiles.isEmpty()) Text(PlayStyleText.qualifyNote(), fontSize = 11.sp, color = IronTheme.dim)
        PercentileBars(a, v.percentiles)
        ChartGrid(a, rules, own, picked = scope, pick = { p -> scope = if (scope == p) "all" else p }, powerName = powerName)
        if (v.story.isNotEmpty()) Text(v.story, fontSize = 11.sp, color = IronTheme.dim)
    }
}

/** 1. Percentile bars, or before percentiles (fewer than 5 online wars in this view) the values alone, as tiles. */
@Composable
fun PercentileBars(a: Analytics, pct: Map<String, Double?>) {
    if (!PlayStyleText.hasPercentiles(pct)) {
        BoxWithConstraints(Modifier.fillMaxWidth().semantics { contentDescription = "Play style" }) {
            val cols = max(1, floor((maxWidth.value + 6) / 116).toInt()).coerceAtMost(PlayStyleText.METRICS.size)
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                for (row in PlayStyleText.METRICS.chunked(cols)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                        for ((key, label) in row) {
                            val value = PlayStyleText.metricText(key, a.metrics[key])
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier
                                    .weight(1f)
                                    .background(IronTheme.ink3, RoundedCornerShape(8.dp))
                                    .padding(horizontal = 6.dp, vertical = 8.dp)
                                    .clearAndSetSemantics { contentDescription = "$label: $value" },
                            ) {
                                Text(value, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = IronTheme.text)
                                Text(label.uppercase(), fontSize = 9.5.sp, letterSpacing = 0.6.sp, color = IronTheme.dim, textAlign = TextAlign.Center)
                            }
                        }
                        repeat(cols - row.size) { Spacer(Modifier.weight(1f)) }
                    }
                }
            }
        }
        return
    }
    val measurer = rememberTextMeasurer()
    Column(verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth().semantics { contentDescription = "Percentile rankings" }) {
        for ((key, label) in PlayStyleText.METRICS) {
            val p = pct[key]
            val value = PlayStyleText.metricText(key, a.metrics[key])
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth().clearAndSetSemantics {
                    contentDescription = "$label: $value" + (p?.let { ", ${PlayStyleText.jsRound(it)}th percentile" } ?: "")
                },
            ) {
                Text(label, fontSize = 11.sp, color = IronTheme.dim, modifier = Modifier.widthIn(min = 90.dp).fillMaxWidth(0.3f))
                Canvas(Modifier.weight(1f).height(24.dp)) {
                    val trackH = 8.dp.toPx()
                    val top = (size.height - trackH) / 2
                    drawRoundRect(IronTheme.ink3, Offset(0f, top), Size(size.width, trackH), androidx.compose.ui.geometry.CornerRadius(trackH / 2))
                    if (p != null) {
                        val c = pctColor(p)
                        val x = (size.width * p / 100).toFloat()
                        drawRoundRect(c.copy(alpha = 0.55f), Offset(0f, top), Size(x, trackH), androidx.compose.ui.geometry.CornerRadius(trackH / 2))
                        val r = 11.dp.toPx()
                        val cx = x.coerceIn(r, size.width - r)
                        drawCircle(IronTheme.ink, r, Offset(cx, size.height / 2))
                        drawCircle(c, r - 2.dp.toPx(), Offset(cx, size.height / 2))
                        val t = measurer.measure("${PlayStyleText.jsRound(p)}", TextStyle(fontSize = 10.sp, fontWeight = FontWeight.Bold, color = IronTheme.text))
                        drawText(t, topLeft = Offset(cx - t.size.width / 2f, size.height / 2 - t.size.height / 2f))
                    }
                }
                Text(value, fontSize = 11.sp, color = IronTheme.text, textAlign = TextAlign.End, modifier = Modifier.width(56.dp))
            }
        }
    }
}

/** The charts, laid out like the web's auto-fit grid: as many 260dp columns as fit, the battle map across them all. */
@Composable
private fun ChartGrid(a: Analytics, rules: Rules, own: Boolean, picked: String, pick: (String) -> Unit, powerName: (String) -> String) {
    val context = LocalContext.current
    val map = remember { runCatching { MapData.load(context) }.getOrNull() }
    val charts = buildList<@Composable () -> Unit> {
        if (max(a.incomeCurve.size, a.baselineCurve?.size ?: 0) >= 2) add { IncomeCurve(a, own) }
        if (PlayStyleText.SPEND.any { a.spendMix[it.first] > 0 }) add { SpendMix(a.spendMix) }
        add { PowerWheel(a, picked, pick, powerName) }
    }
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val cols = max(1, floor((maxWidth.value + 12) / 272).toInt()).coerceAtMost(charts.size)
        val mapH = min(maxWidth * ((map?.h ?: 1f) / (map?.w ?: 2f)), 280.dp)
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            for (row in charts.chunked(cols)) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                    for (c in row) Box(Modifier.weight(1f)) { c() }
                    repeat(cols - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
            if (map != null) BattleMap(a, map, rules, own, mapH)
        }
    }
}

/** 2. Income by round: the player's mean, over the average player's for the same powers. */
@Composable
fun IncomeCurve(a: Analytics, own: Boolean = true) {
    val mine = a.incomeCurve
    val base = a.baselineCurve.orEmpty()
    val n = max(mine.size, base.size)
    if (n < 2) return
    val all = mine + base
    val top = max(1.0, all.maxOrNull() ?: 1.0)
    val low = max(0.0, floor((all.minOrNull() ?: 0.0) * 0.8))
    val span = max(1.0, top - low)
    val measurer = rememberTextMeasurer()
    val desc = "Income by round: ${mine.joinToString(", ") { PlayStyleText.jsNum(it) }}" +
        if (base.isNotEmpty()) "; average player ${base.joinToString(", ") { PlayStyleText.jsNum(it) }}" else ""
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Caption("Income by round")
        Canvas(Modifier.fillMaxWidth().height(120.dp).clearAndSetSemantics { contentDescription = desc }) {
            val pad = 22.dp.toPx(); val right = 6.dp.toPx(); val topPad = 8.dp.toPx()
            fun x(i: Int) = pad + i * (size.width - pad - right) / (n - 1)
            fun y(v: Double) = (size.height - pad - (v - low) * (size.height - pad - topPad) / span).toFloat()
            drawLine(IronTheme.line, Offset(pad, size.height - pad), Offset(size.width - right, size.height - pad), 1.dp.toPx())
            val tick = TextStyle(fontSize = 9.sp, color = IronTheme.faint)
            fun label(s: String, px: Float, py: Float, end: Boolean) {
                val t = measurer.measure(s, tick)
                drawText(t, topLeft = Offset(if (end) px - t.size.width else px, py - t.size.height / 2f))
            }
            label(PlayStyleText.jsRound(top).toString(), pad - 4.dp.toPx(), y(top), end = true)
            label(PlayStyleText.jsNum(low), pad - 4.dp.toPx(), y(low), end = true)
            label("1", pad, size.height - 9.dp.toPx(), end = false)
            label("$n", size.width - right, size.height - 9.dp.toPx(), end = true)
            fun path(c: List<Double>) = Path().apply { c.forEachIndexed { i, v -> if (i == 0) moveTo(x(i), y(v)) else lineTo(x(i), y(v)) } }
            if (base.size > 1) drawPath(path(base), IronTheme.dim, style = Stroke(1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(4.dp.toPx(), 3.dp.toPx()))))
            drawPath(path(mine), IronTheme.brass, style = Stroke(2.5.dp.toPx()))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            LegendSwatch(IronTheme.brass, if (own) "You" else "This player")
            if (base.size > 1) LegendSwatch(IronTheme.dim, "Average player")
        }
    }
}

private fun spendColor(key: String): Color = when (key) {
    "land" -> IronTheme.brass
    "air" -> IronTheme.teamColor("Allies")
    "sea" -> IronTheme.good
    "research" -> warnColor
    else -> IronTheme.dim
}

/** 4. Where the credits went. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SpendMix(mix: Spend) {
    val parts = PlayStyleText.SPEND.filter { mix[it.first] > 0 }
    if (parts.isEmpty()) return
    val pctOf = { k: String -> PlayStyleText.jsRound(mix[k] * 100) }
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Caption("Spending")
        Row(
            Modifier.fillMaxWidth().height(14.dp).clip(RoundedCornerShape(4.dp)).background(IronTheme.ink3)
                .clearAndSetSemantics { contentDescription = parts.joinToString(", ") { "${it.second} ${pctOf(it.first)}%" } },
        ) {
            for ((k, _) in parts) Box(Modifier.weight(mix[k].toFloat()).widthIn(min = 2.dp).height(14.dp).background(spendColor(k)))
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            for ((k, label) in parts) LegendSwatch(spendColor(k), "$label ${pctOf(k)}%")
        }
    }
}

/** 5. The five powers: wars played and won; tap one to look at that power alone (tap again for Overall). */
@Composable
fun PowerWheel(a: Analytics, picked: String, pick: (String) -> Unit, powerName: (String) -> String) {
    val most = max(1, a.powers.maxOfOrNull { it.wars } ?: 1)
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Caption("By power")
        Row(horizontalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.fillMaxWidth()) {
            for (p in a.powers) {
                val color = IronTheme.powerColor(p.power)
                val rate = p.winRate?.let { "${PlayStyleText.jsRound(it * 100)}%" }
                val shape = RoundedCornerShape(8.dp)
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(2.dp),
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 96.dp)
                        .clip(shape)
                        .background(IronTheme.ink3)
                        .border(1.dp, if (picked == p.power) IronTheme.brass else IronTheme.line, shape)
                        .clickable(enabled = p.wars > 0) { pick(p.power) }
                        .clearAndSetSemantics {
                            contentDescription = "${powerName(p.power)}: ${p.wars} wars, ${rate?.let { "$it won" } ?: "none"}"
                            role = Role.Button
                            selected = picked == p.power
                        }
                        .padding(horizontal = 2.dp, vertical = 4.dp),
                ) {
                    Canvas(Modifier.width(14.dp).height(48.dp).clip(RoundedCornerShape(3.dp)).background(IronTheme.ink2)) {
                        val played = size.height * p.wars / most
                        val won = size.height * p.wins / most
                        drawRect(color.copy(alpha = 0.35f), Offset(0f, size.height - played), Size(size.width, played))
                        drawRect(color, Offset(0f, size.height - won), Size(size.width, won))
                    }
                    Text(rate ?: "–", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = if (p.wars > 0) IronTheme.text else IronTheme.faint)
                    Text(powerName(p.power), fontSize = 10.sp, lineHeight = 12.sp, color = IronTheme.dim, maxLines = 2, textAlign = TextAlign.Center)
                }
            }
        }
    }
}

/**
 * 3. Where the player fights: one dot per place at its label point (map.json), sized by battles, green won more / red
 * lost more, filled for attacks and ringed for defences, over the land.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BattleMap(a: Analytics, map: MapData, rules: Rules, own: Boolean, height: Dp) {
    val spots = remember(a, map) { a.fights.filter { map.anchor(it.loc) != null }.take(60) }
    if (spots.isEmpty()) return
    val most = spots.maxOf { it.attacks + it.defenses }.coerceAtLeast(1)
    val land = remember(map) {
        Path().apply {
            fillType = PathFillType.EvenOdd
            for (r in map.regions) for (ring in r.rings) {
                if (ring.size < 6) continue
                moveTo(ring[0], ring[1])
                var i = 2
                while (i + 1 < ring.size) { lineTo(ring[i], ring[i + 1]); i += 2 }
                close()
            }
        }
    }
    val placeName = { id: String -> rules.regions[id]?.name ?: rules.seaNames[id] ?: id }
    val desc = "Battles by place: " + spots.take(8).joinToString(", ") { "${placeName(it.loc)} ${it.attacks + it.defenses}" }
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Caption(if (own) "Where you fight" else "Where they fight")
        Canvas(
            Modifier.fillMaxWidth().height(height).clip(RoundedCornerShape(Tokens.radiusSmall.dp)).background(IronTheme.ink2)
                .clearAndSetSemantics { contentDescription = desc },
        ) {
            val s = minOf(size.width / map.w, size.height / map.h)
            val ox = (size.width - map.w * s) / 2
            val oy = (size.height - map.h * s) / 2
            withTransform({ translate(ox, oy); scale(s, s, Offset.Zero) }) {
                drawPath(land, IronTheme.ink3)
                drawPath(land, IronTheme.lineSoft, style = Stroke(1f / s))
                for (f in spots) {
                    val at = map.anchor(f.loc) ?: continue
                    val n = f.attacks + f.defenses
                    val rad = 9f + 26f * n / most
                    val c = if (f.won >= f.lost) IronTheme.good else IronTheme.bad
                    if (f.attacks >= f.defenses) drawCircle(c.copy(alpha = 0.7f), rad, Offset(at.x, at.y))
                    drawCircle(c, rad, Offset(at.x, at.y), style = Stroke(3f))
                }
            }
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            LegendSwatch(IronTheme.good, "Won more")
            LegendSwatch(IronTheme.bad, "Lost more")
            Text("Filled: attacked · ring: defended", fontSize = 11.sp, color = IronTheme.dim)
        }
    }
}
