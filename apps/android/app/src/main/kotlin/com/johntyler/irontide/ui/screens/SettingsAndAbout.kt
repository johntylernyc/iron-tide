package com.johntyler.irontide.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.johntyler.irontide.engine.GameStore
import com.johntyler.irontide.engine.GameVM
import com.johntyler.irontide.engine.Rulebook
import com.johntyler.irontide.engine.Rules
import com.johntyler.irontide.online.OnlineService
import com.johntyler.irontide.online.PlayerProfile
import java.text.DateFormat
import java.util.Date
import com.johntyler.irontide.ui.game.ConfirmDialog
import com.johntyler.irontide.ui.theme.BrassButton
import com.johntyler.irontide.ui.theme.IronCard
import com.johntyler.irontide.ui.theme.IronTheme
import com.johntyler.irontide.ui.theme.PowerDot

@Composable
fun SettingsScreen(
    store: GameStore,
    rules: Rules,
    rulebook: Rulebook,
    game: GameVM,
    animatedDice: Boolean,
    onCloseOnline: () -> Unit,
    onLeaveOnlineGame: (String) -> Unit,
    onDone: () -> Unit,
    /** The open online game's human seats: power to player reference, so a name opens their profile (#261). */
    seatRefs: Map<String, String> = emptyMap(),
    loadPlayer: suspend (String) -> PlayerProfile = { throw IllegalStateException("offline") },
) {
    var confirmingAbandon by remember { mutableStateOf(false) }
    var confirmingLeave by remember { mutableStateOf(false) }
    // Forfeit while the war runs; once it has a winner (or the server ended it) it is just left (web App.tsx, #261).
    val leaveStatus = if (game.header.winner != null || game.online?.status == "finished") "finished" else "active"
    var showRulebook by remember { mutableStateOf(false) }

    if (showRulebook) {
        RulebookScreen(rulebook = rulebook, onDone = { showRulebook = false })
        return
    }

    Box(modifier = Modifier.fillMaxSize().background(IronTheme.ink2)) {
        Column(modifier = Modifier.fillMaxSize()) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier
                    .fillMaxWidth()
                    .background(IronTheme.ink)
                    .statusBarsPadding()
                    .windowInsetsPadding(WindowInsets.displayCutout.only(WindowInsetsSides.Horizontal))
                    .windowInsetsPadding(WindowInsets.navigationBars.only(WindowInsetsSides.Horizontal))
                    .padding(horizontal = 16.dp, vertical = 10.dp),
            ) {
                Text("Settings", fontFamily = FontFamily.Serif, fontSize = 20.sp, fontWeight = FontWeight.Bold, color = IronTheme.text)
                BrassButton(onClick = onDone) { Text("Done") }
            }
            Column(
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier
                    .fillMaxSize()
                    .windowInsetsPadding(WindowInsets.displayCutout.only(WindowInsetsSides.Horizontal))
                    .windowInsetsPadding(WindowInsets.navigationBars.only(WindowInsetsSides.Horizontal + WindowInsetsSides.Bottom))
                    .verticalScroll(rememberScrollState())
                    .padding(14.dp),
            ) {
                IronCard {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        BrassButton(onClick = { onDone(); store.goHome() }, modifier = Modifier.weight(1f)) { Text("Home") }
                        BrassButton(onClick = { showRulebook = true }, modifier = Modifier.weight(1f)) { Text("Rulebook") }
                    }
                }
                if (game.online == null) {
                    IronCard {
                        Text("PLAYERS", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = IronTheme.dim)
                        for (p in rules.powers) {
                            val role = game.controllers[p.id] ?: "human"
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                PowerDot(p.id, size = 10.dp)
                                Text(p.name, fontSize = 14.sp, color = IronTheme.text, modifier = Modifier.weight(1f))
                                BrassButton(
                                    onClick = { store.send("kind" to "setController", "power" to p.id, "controller" to "human") },
                                    on = role == "human",
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                ) { Text("Human", fontSize = 11.sp) }
                                BrassButton(
                                    onClick = { store.send("kind" to "setController", "power" to p.id, "controller" to "bot") },
                                    on = role == "bot",
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                ) { Text("Bot", fontSize = 11.sp) }
                            }
                        }
                    }
                }
                IronCard {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                        Text("Play battle scenes", fontSize = 14.sp, color = IronTheme.text, modifier = Modifier.weight(1f))
                        Switch(
                            checked = game.header.watch3d,
                            onCheckedChange = { store.send("kind" to "setWatch3d", "on" to it) },
                            colors = SwitchDefaults.colors(checkedTrackColor = IronTheme.brass),
                        )
                    }
                    // #294: what the CPU powers did since my last turn, as a card over the map (web CpuSummaryToggle)
                    val cpuSummaryOn = store.state.collectAsState().value.cpuSummary
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                        Text("Show CPU turn summary", fontSize = 14.sp, color = IronTheme.text, modifier = Modifier.weight(1f))
                        Switch(
                            checked = cpuSummaryOn,
                            onCheckedChange = { store.setCpuSummary(it) },
                            colors = SwitchDefaults.colors(checkedTrackColor = IronTheme.brass),
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                        Text("Animated dice (2D board)", fontSize = 14.sp, color = IronTheme.text, modifier = Modifier.weight(1f))
                        Switch(
                            checked = animatedDice,
                            onCheckedChange = { store.setAnimatedDice(it) },
                            colors = SwitchDefaults.colors(checkedTrackColor = IronTheme.brass),
                        )
                    }
                }
                game.online?.let { o ->
                    // web: the Game drawer's players (App.tsx), each other human's name opening their profile, then the
                    // turn timer and your grace periods used (idleText.ts timerNote / strikesNote; iOS SettingsView).
                    IronCard {
                        Text("PLAYERS", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = IronTheme.dim)
                        for (r in o.roster) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                PowerDot(r.power, size = 10.dp)
                                Text(r.name, fontSize = 14.sp, color = IronTheme.text, modifier = Modifier.weight(1f))
                                PlayerName(
                                    refId = seatRefs[r.power].takeIf { !r.cpu },
                                    name = r.player,
                                    me = r.you,
                                    rules = rules,
                                    load = loadPlayer,
                                    fontSize = 12.sp,
                                    color = if (r.you) IronTheme.brass else IronTheme.dim,
                                )
                                if (r.you) Text("(you)", fontSize = 12.sp, color = IronTheme.brass)
                            }
                        }
                        val deadline = o.deadline
                        if (deadline != null && game.header.winner == null) {
                            val at = remember(deadline) { DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT).format(Date(deadline.toLong())) }
                            val holds = o.mine.contains(game.header.active)
                            Text(OnlineService.timerNote(at, holds, o.grace == true), fontSize = 11.sp, color = if (o.grace == true && holds) IronTheme.bad else IronTheme.dim)
                        }
                        OnlineService.strikesNote(o.timeouts ?: 0, o.maxGrace ?: 2)?.let { note ->
                            Text(note, fontSize = 11.sp, color = if (o.grace == true && o.holdsTurn) IronTheme.bad else IronTheme.dim)
                        }
                    }
                }
                IronCard {
                    if (game.online != null) {
                        BrassButton(onClick = { onDone(); onCloseOnline(); store.send("kind" to "quit") }, modifier = Modifier.fillMaxWidth()) {
                            Text("Close game")
                        }
                        Text("The game carries on on the server. Open it again from the home screen, here or on any device you sign in on.", fontSize = 11.sp, color = IronTheme.dim)
                        BrassButton(onClick = { confirmingLeave = true }, modifier = Modifier.fillMaxWidth()) {
                            Text("${OnlineService.leaveWord(leaveStatus)} game", color = IronTheme.bad)
                        }
                    } else {
                        BrassButton(onClick = { confirmingAbandon = true }, modifier = Modifier.fillMaxWidth()) {
                            Text("New game…", color = IronTheme.bad)
                        }
                    }
                }
            }
        }

        if (confirmingAbandon) {
            ConfirmDialog(
                title = "Abandon this game and start a new one?",
                message = null,
                confirm = "Abandon game",
                onConfirm = { confirmingAbandon = false; onDone(); store.send("kind" to "quit") },
                onCancel = { confirmingAbandon = false },
            )
        }

        if (confirmingLeave) {
            game.online?.let { o ->
                ConfirmDialog(
                    title = OnlineService.leaveTitle(o.name, leaveStatus),
                    message = OnlineService.leaveMessage(leaveStatus),
                    confirm = "${OnlineService.leaveWord(leaveStatus)} game",
                    onConfirm = {
                        confirmingLeave = false
                        onDone()
                        onLeaveOnlineGame(o.gameId)
                    },
                    onCancel = { confirmingLeave = false },
                )
            }
        }
    }
}

@Composable
fun AboutScreen(onClose: () -> Unit) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier
            .fillMaxSize()
            .background(IronTheme.ink)
            .safeDrawingPadding()
            .verticalScroll(rememberScrollState())
            .padding(24.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.widthIn(max = 560.dp).fillMaxWidth()) {
            Text("About this game and AI use", fontFamily = FontFamily.Serif, fontSize = 22.sp, fontWeight = FontWeight.Bold, color = IronTheme.text)
            Text(
                "I built Iron Tide with Claude, an AI assistant made by Anthropic. I am a hobbyist war strategy gamer, and I have played video and board strategy games for more than 20 years, including Axis & Allies, Stellaris, the Total War series, Age of Empires II and IV, and countless tabletop games.",
                fontSize = 14.sp,
                color = IronTheme.text,
            )
            Text(
                "I used AI because I am one person making this in my spare time. I have put real thought and care into the mechanics and the balance, and I believe long-time players of tabletop grand strategy games will find it compelling.",
                fontSize = 14.sp,
                color = IronTheme.text,
            )
            Text("Feedback is welcome. Email me at support@irontide1942.com.", fontSize = 14.sp, color = IronTheme.brass)
            Text(
                "The games named above are my influences. Iron Tide is an original game and is not affiliated with them.",
                fontSize = 12.sp,
                color = IronTheme.dim,
            )
            Spacer(Modifier.padding(top = 4.dp))
            BrassButton(onClick = onClose, prominent = true) { Text("Close") }
        }
    }
}
