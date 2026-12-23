package com.johntyler.irontide.ui.game

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.johntyler.irontide.engine.CpuSummaryVM
import com.johntyler.irontide.engine.GameStore
import com.johntyler.irontide.ui.theme.BrassButton
import com.johntyler.irontide.ui.theme.IronTheme
import com.johntyler.irontide.ui.theme.Tokens
import com.johntyler.irontide.ui.theme.parseHexColor

/**
 * The CPU turn summary (#294): what the CPU powers did since my last turn, one section per turn. It floats over the
 * map, which draws the summary's attack arrows and deploy markers while it is open; a line with a place centres the
 * map on it and selects it (bridge `routeSelect`, never a move). Close dismisses it (bridge `closeCpuSummary`).
 * Web: CpuSummary.tsx; iOS: CpuSummaryCard in MoveTray.swift. Size and position come from the caller (regular or cover layout).
 */
@Composable
fun CpuSummaryCard(
    store: GameStore,
    summary: CpuSummaryVM,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(IronTheme.ink2.copy(alpha = 0.95f))
            .border(1.dp, IronTheme.line, RoundedCornerShape(14.dp))
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text(
            "CPU turns",
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            color = IronTheme.text,
            modifier = Modifier.semantics { heading() },
        )
        Column(
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier
                .weight(1f, fill = false)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState()),
        ) {
            for (turn in summary.turns) {
                Column(verticalArrangement = Arrangement.spacedBy(1.dp), modifier = Modifier.fillMaxWidth()) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier.semantics(mergeDescendants = true) { heading() },
                    ) {
                        Box(Modifier.size(9.dp).clip(CircleShape).background(parseHexColor(turn.color)))
                        Text(
                            "${turn.name}, round ${turn.round}",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = IronTheme.text,
                        )
                    }
                    for (line in turn.lines) {
                        SummaryLine(line, onShow = line.loc?.let { loc -> { store.showSummaryPlace(loc) } })
                    }
                }
            }
        }
        BrassButton(
            onClick = { store.closeCpuSummary() },
            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 4.dp),
            modifier = Modifier.align(Alignment.End),
        ) {
            Text("Close", fontSize = 12.sp)
        }
    }
}

/** The line already says how a battle ended; like the web card, its colour shows whether the CPU came out ahead. */
@Composable
private fun SummaryLine(line: CpuSummaryVM.Line, onShow: (() -> Unit)?) {
    val color = when {
        line.result == "won" -> IronTheme.good
        line.result in setOf("lost", "draw", "retreated") -> IronTheme.bad
        onShow != null -> IronTheme.text
        else -> IronTheme.dim
    }
    Text(
        line.text,
        fontSize = 12.sp,
        color = color,
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(6.dp))
            .let { m -> if (onShow != null) m.clickable(role = Role.Button, onClickLabel = "Show on map", onClick = onShow) else m }
            .defaultMinSize(minHeight = if (onShow != null) Tokens.minTarget.dp else 0.dp)
            .wrapContentHeight(Alignment.CenterVertically)
            .padding(start = 15.dp, end = 4.dp, top = 2.dp, bottom = 2.dp),
    )
}
