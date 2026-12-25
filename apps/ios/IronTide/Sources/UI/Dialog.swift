// In-game dialogs, in place of stock system alerts: ink panel, brass edge, serif heading, brass buttons.
// Web counterpart: .rbox / .cargopop in apps/web/src (design.css, styles.css).
import SwiftUI

/// A centred panel over a dimmed backdrop. Scrolls when a phone held sideways has little height.
struct GameDialog<Content: View>: View {
    var badge: String? = nil
    var badgeColor: Color = Theme.brass
    var edge: Color = Theme.line
    let title: String
    let onClose: () -> Void
    @ViewBuilder var content: Content
    /// VoiceOver starts on the title when the dialog opens (web: a11y/modal.ts moves focus into the dialog).
    @AccessibilityFocusState private var titleFocused: Bool

    var body: some View {
        ZStack {
            Color.black.opacity(0.6).ignoresSafeArea().onTapGesture(perform: onClose)
            // natural height while it fits; taller content scrolls instead of running off a phone's short screen
            ViewThatFits(in: .vertical) {
                inner
                ScrollView { inner }
            }
            .frame(maxWidth: 440)
            .frame(maxHeight: 520)
            .background(Theme.ink2, in: .rect(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(edge))
            .shadow(color: .black.opacity(0.6), radius: 30, y: 16)
            .padding(16)
        }
        .transition(.opacity)
        // Modal for VoiceOver (nothing behind is reachable); the escape gesture (two-finger Z) and a hardware keyboard's
        // Escape close it like a tap outside, the same as Escape on the web. Dialogs that must be answered pass their
        // cancel choice as onClose (AdvanceDialog: Go back; ConfirmDialog: Cancel), so escaping never confirms anything.
        .accessibilityAddTraits(.isModal)
        .accessibilityAction(.escape, onClose)
        .background { Button("Close", action: onClose).keyboardShortcut(.cancelAction).hidden().accessibilityHidden(true) }
        .onAppear { titleFocused = true }
        // focus goes back to the screen behind (VoiceOver re-reads it) when the dialog closes
        .onDisappear { AccessibilityNotification.ScreenChanged().post() }
    }

    private var inner: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let badge { Text(badge.uppercased()).font(Theme.display(11, .semibold)).kerning(2).foregroundStyle(badgeColor) }
            Text(title).font(Theme.display(22, .bold)).foregroundStyle(Theme.text)
                .accessibilityAddTraits(.isHeader).accessibilityFocused($titleFocused)
            content
        }
        .padding(20)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct ResearchDialog: View {
    let r: PanelVM.ResearchResult
    let onClose: () -> Void

    var body: some View {
        let wins = r.attempts.filter(\.hit)
        let title = wins.isEmpty ? "\(r.name)'s research comes up empty" : wins.count == 1 ? "\(r.name) makes a breakthrough" : "\(wins.count) breakthroughs for \(r.name)"
        GameDialog(badge: wins.isEmpty ? "No breakthrough" : "Breakthrough",
                   badgeColor: wins.isEmpty ? Theme.bad : Theme.good,
                   edge: wins.isEmpty ? Theme.bad.opacity(0.4) : Theme.good.opacity(0.4),
                   title: title, onClose: onClose) {
            HStack(spacing: 8) {
                ForEach(Array(r.attempts.enumerated()), id: \.offset) { _, a in
                    VStack(spacing: 2) {
                        Text("\(a.roll)").font(Theme.display(22, .bold).monospacedDigit())
                        Text(a.hit ? "Success" : "Failed").font(Theme.ui(11))
                    }
                    .frame(width: 64, height: 56)
                    .foregroundStyle(a.hit ? Theme.hit : Theme.miss)
                    .background(Theme.ink3, in: .rect(cornerRadius: 10))
                    .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(a.hit ? Theme.hit : Theme.miss))
                }
            }
            Text("Each attempt succeeds on a roll of 2 or less. Rolled \(r.attempts.map { String($0.roll) }.joined(separator: ", ")). Spent \(r.cost)\(Coin.glyph).")
                .font(Theme.ui(13)).foregroundStyle(Theme.dim)
            ForEach(Array(r.attempts.enumerated()), id: \.offset) { _, a in
                if a.hit, let n = a.name {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(n).font(Theme.ui(15, .semibold))
                        Text(a.text ?? "").font(Theme.ui(13)).foregroundStyle(Theme.dim)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading).padding(10)
                    .background(Theme.ink3, in: .rect(cornerRadius: 9))
                    .overlay(alignment: .leading) { Rectangle().fill(Theme.brass).frame(width: 3) }
                    .clipShape(.rect(cornerRadius: 9))
                }
            }
            if wins.isEmpty { Text("Misses carry nothing forward; each attempt is rolled fresh next turn.").font(Theme.ui(13)).foregroundStyle(Theme.dim) }
            Button(action: onClose) { Text("Continue to purchase").frame(maxWidth: .infinity) }.buttonStyle(.brassProminent)
        }
    }
}

/// Confirmation in the same style, for destructive choices.
struct ConfirmDialog: View {
    let title: String, message: String?, confirm: String
    let onConfirm: () -> Void, onCancel: () -> Void
    var body: some View {
        GameDialog(title: title, onClose: onCancel) {
            if let message { Text(message).font(Theme.ui(13)).foregroundStyle(Theme.dim) }
            HStack {
                Button(action: onCancel) { Text("Cancel").frame(maxWidth: .infinity) }.buttonStyle(.brass)
                Button(action: onConfirm) { Text(confirm).frame(maxWidth: .infinity) }.buttonStyle(.brassProminent)
            }
        }
    }
}

/// "Move on without doing anything in this phase?" (and "end turn and forfeit units with nowhere to deploy?"). Wording comes from the shared engine helper `idleAdvance`; web counterpart: ConfirmAdvance.tsx.
struct AdvanceDialog: View {
    let ask: PanelVM.AdvanceAsk
    let confirm: () -> Void
    let cancel: () -> Void

    var body: some View {
        GameDialog(badge: "Next phase", title: ask.title, onClose: cancel) {
            Text(ask.body).font(Theme.ui(15)).foregroundStyle(Theme.dim)
            HStack(spacing: 10) {
                Button(action: confirm) { Text(ask.confirm).frame(maxWidth: .infinity) }.buttonStyle(.brassProminent)
                Button(action: cancel) { Text("Go back").frame(maxWidth: .infinity) }.buttonStyle(.brass)
            }
        }
    }
}

/// The attack plan (#291): odds, loss order, keep-land and the bombing-raid choice, with Confirm and Cancel. A dialog
/// over every layout (side panel open or closed, the phone's drawer, the folded Duo's cover), so Confirm is never below
/// the fold. A tap outside, the escape gesture or a hardware Escape is Cancel. Web: PlanModal in App.tsx; Android:
/// PlanDialog in Dialogs.kt.
struct PlanDialog: View {
    let store: GameStore
    let plan: PanelVM.Plan

    var body: some View {
        let raid = plan.raid?.on == true
        GameDialog(badge: raid ? "Bombing raid" : "Attack plan", title: raid ? "Bombers over \(plan.name)" : "Attack \(plan.name)",
                   onClose: { store.send(["kind": "planCancel"]) }) {
            if let r = plan.raid, r.canFight {
                HStack(spacing: 6) {
                    Button { store.send(["kind": "planMission", "raid": true]) } label: { Text("Bombing raid on the facility").frame(maxWidth: .infinity) }.buttonStyle(.brass(on: r.on))
                    Button { store.send(["kind": "planMission", "raid": false]) } label: { Text("Attack the defenders").frame(maxWidth: .infinity) }.buttonStyle(.brass(on: !r.on))
                }
            }
            if let r = plan.raid, r.on {
                Text("Strategic bombing raid on the industrial facility (capacity \(r.capacity)/\(r.max)\(r.damage > 0 ? ", \(r.damage) damage already" : "")).").font(Theme.ui(13))
                Text(r.guns > 0 ? "Warning: \(r.flak)" : r.flak).font(Theme.ui(12)).foregroundStyle(r.guns > 0 ? Theme.brass : Theme.dim)
                Text(plan.army).font(Theme.ui(13))
                buttons(confirm: "Launch bombing raid", enabled: true)
            } else {
                if let note = plan.costNote { Text(note).font(Theme.ui(12)).foregroundStyle(Theme.brass) }
                if plan.soloHint == true { Text("Want to bomb the facility instead? Bombers raid only when sent on their own: send the bombers separately to choose a bombing raid.").font(Theme.ui(12)).foregroundStyle(Theme.dim) }
                if plan.seaFirst == true { Text("Enemy ships hold this sea zone. The sea battle is fought first; the troops land only if you win it, and the transports and everything aboard sink if you lose.").font(Theme.ui(12)).foregroundStyle(Theme.dim) }
                Text(plan.army).font(Theme.ui(13))
                if let odds = plan.odds { OddsBar(odds: odds).padding(8).background(Theme.ink, in: .rect(cornerRadius: 8)) }
                ForEach(plan.odds?.notes ?? [], id: \.self) { Text($0).font(Theme.ui(12)).foregroundStyle(Theme.brass) }
                if !plan.legal { Text("That attack isn't legal.").font(Theme.ui(13)).foregroundStyle(Theme.bad) }
                if plan.order.count > 1 {
                    Text("One loss order for this whole attack, wherever the units came from: losses are taken left to right. Tap a unit to move it earlier.").font(Theme.ui(12)).foregroundStyle(Theme.dim)
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack { ForEach(plan.order) { o in
                            Button(o.label) { store.send(["kind": "planOrder", "unit": o.unit]) }.buttonStyle(.brass)
                        } }
                    }
                }
                Toggle("Keep one land unit alive (dies last)", isOn: Binding(get: { plan.keepLand }, set: { store.send(["kind": "keepLand", "on": $0]) }))
                    .font(Theme.ui(13)).tint(Theme.good)
                buttons(confirm: "Confirm attack", enabled: plan.legal)
            }
        }
    }

    private func buttons(confirm: String, enabled: Bool) -> some View {
        HStack(spacing: 10) {
            Button { store.send(["kind": "planConfirm"]) } label: { Text(confirm).frame(maxWidth: .infinity) }.buttonStyle(.brassProminent).disabled(!enabled)
            Button { store.send(["kind": "planCancel"]) } label: { Text("Cancel").frame(maxWidth: .infinity) }.buttonStyle(.brass)
        }
    }
}
