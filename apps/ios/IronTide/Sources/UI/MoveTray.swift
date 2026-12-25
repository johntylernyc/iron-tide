// One big tile per kind of unit, shared by every layout whose side panel is closed: tap to add one to the
// order, the minus badge to take one back, then tap a destination on the map. Mirrors MoveTray in apps/web.
import SwiftUI

extension GameVM {
    /// A card in the panel is waiting for an answer mid-move (which transport to load): layouts that keep the panel
    /// closed while moving must open it. The attack plan is a dialog over every layout instead (#291: PlanDialog).
    var deciding: Bool { panel.boardAsk != nil }

    /// The units that can move from the selected place, when the player is moving and no card is waiting.
    var moveTray: PanelVM.Location? {
        guard header.human, ["combat_move", "noncombat"].contains(header.phase), !deciding,
              let loc = panel.location, loc.canSelect || !ordersAt(loc.id).isEmpty else { return nil }
        return loc
    }

    /// Orders already given that start or end in this place, so they can be cancelled from the map.
    func ordersAt(_ id: String) -> [PanelVM.Move] {
        (panel.moves ?? []).filter { $0.to == id || $0.from == id }
    }
}

struct MoveTray: View {
    let store: GameStore
    let loc: PanelVM.Location
    var orders: [PanelVM.Move] = []
    /// Opens the orders panel (to cancel or edit orders already declared).
    var onOrders: () -> Void = {}

    /// One big tile per kind of unit: tap to add one to the order, the minus badge to take one back.
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Text(loc.picked > 0 ? "\(loc.picked) picked · tap a destination" : loc.name).font(Theme.ui(12, .semibold)).lineLimit(1)
                Spacer(minLength: 0)
                if loc.rows.contains(where: \.movable) { Button("All") { store.send(["kind": "selectAll"]) }.buttonStyle(.brass) }
                Button("Orders", systemImage: "list.bullet", action: onOrders).labelStyle(.iconOnly).buttonStyle(.brass)
                Button("Close", systemImage: "xmark") { store.tap(nil) }.labelStyle(.iconOnly).buttonStyle(.brass)
            }
            if loc.picked > 0, let p = loc.pickedPower {
                Text("Picked: \(p.text)").font(Theme.ui(11).monospacedDigit()).foregroundStyle(Theme.brass)
            }
            if !orders.isEmpty, loc.picked == 0 { ScrollView { ordersHere }.frame(maxHeight: min(130, CGFloat(orders.count) * 42 + 30)) }
            if loc.rows.contains(where: \.movable) { ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(loc.rows.filter(\.movable)) { row in
                        Button { store.send(["kind": "bump", "key": row.key, "delta": 1]) } label: {
                            VStack(spacing: 1) {
                                PieceIcon(owner: row.owner, type: row.type, size: 28)
                                Text(row.label.replacingOccurrences(of: #"^\d+× "#, with: "", options: .regularExpression))
                                    .font(Theme.ui(11, .semibold)).lineLimit(1).minimumScaleFactor(0.8)
                                Text("A/D " + (row.stats.split(separator: "·").first.map { $0.trimmingCharacters(in: .whitespaces) } ?? ""))
                                    .font(Theme.ui(10).monospacedDigit()).foregroundStyle(Theme.dim)
                                Text("\(row.selected)/\(row.max)").font(Theme.ui(12, .bold).monospacedDigit())
                            }
                            .frame(width: 92, height: 82)
                        }
                        .buttonStyle(.brass(on: row.selected > 0))
                        .accessibilityLabel("\(row.label), \(row.selected) picked")
                        .overlay(alignment: .topTrailing) {
                            if row.selected > 0 {
                                Button("Fewer \(row.label)", systemImage: "minus.circle.fill") { store.send(["kind": "bump", "key": row.key, "delta": -1]) }
                                    .labelStyle(.iconOnly).font(Theme.ui(20)).foregroundStyle(Theme.brass, Theme.ink)
                                    .offset(x: 6, y: -6)
                            }
                        }
                    }
                }
                .padding(.top, 6).padding(.trailing, 8)
            } }
        }
        .padding(8)
        .frame(maxWidth: 420)
        .background(Theme.ink2.opacity(0.95), in: .rect(cornerRadius: 14))
    }

    /// The orders into or out of this place, each cancellable, plus cancel-all (same as the panel's list).
    private var ordersHere: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack {
                Text("Orders here").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.dim)
                Spacer(minLength: 0)
                if orders.count > 1 {
                    Button("Cancel all \(orders.count)", systemImage: "xmark.circle") {
                        store.send(["kind": "cancelOrder", "indices": orders.map(\.index)])
                    }.buttonStyle(.brass).font(Theme.ui(12))
                }
            }
            ForEach(orders) { m in
                HStack(spacing: 8) {
                    VStack(alignment: .leading, spacing: 0) { Text(m.text).font(Theme.ui(12)); Text(m.sub).font(Theme.ui(11)).foregroundStyle(Theme.dim) }
                    Spacer(minLength: 0)
                    Button { store.send(["kind": "cancelOrder", "index": m.index]) } label: { Image(systemName: "xmark.circle.fill").font(Theme.ui(20)).frame(minWidth: 44, minHeight: 36) }
                        .buttonStyle(.plain).foregroundStyle(Theme.dim)
                        .accessibilityLabel("Cancel \(m.text), \(m.sub)")
                }
            }
        }
    }
}

/// Panel closed, a tap that doesn't open the move tray (an enemy's or empty place, anything outside the move phases, or
/// someone else's turn): what is there, in the tray's place (#292). Name, subtitle, units grouped by owner and their
/// totals; the full card (with steppers) stays in the panel. Web: InspectCard in App.tsx; Android: InspectCard in MoveTray.kt.
struct InspectCard: View {
    let store: GameStore
    let loc: PanelVM.Location
    var ownerColor: Color = Theme.brass
    var onPanel: () -> Void = {}

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Circle().fill(ownerColor).frame(width: 9, height: 9)
                Text(loc.name).font(Theme.ui(15, .semibold)).lineLimit(1)
                    .accessibilityAddTraits(.isHeader)
                Spacer(minLength: 0)
                Button("Show panel", systemImage: "sidebar.right", action: onPanel).labelStyle(.iconOnly).buttonStyle(.brass)
                Button("Close", systemImage: "xmark") { store.tap(nil) }.labelStyle(.iconOnly).buttonStyle(.brass)
            }
            Text(loc.subtitle).font(Theme.ui(11)).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
            // short stacks sit as they are; a crowded zone scrolls inside the card
            ViewThatFits(in: .vertical) { units; ScrollView { units }.scrollBounceBehavior(.basedOnSize) }
                .frame(maxHeight: 200)
        }
        .padding(8)
        .frame(maxWidth: 420)
        .background(Theme.ink2.opacity(0.95), in: .rect(cornerRadius: 14))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("\(loc.name) details")
    }

    private var units: some View {
        VStack(alignment: .leading, spacing: 6) {
            if loc.rows.isEmpty { Text("No units.").font(Theme.ui(12)).foregroundStyle(Theme.dim) }
            ForEach(owners, id: \.self) { o in
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) {
                        Circle().fill(store.color(o)).frame(width: 8, height: 8)
                        Text(store.powerName(o)).font(Theme.ui(12, .semibold))
                    }
                    FlowRow(spacing: 8) {
                        ForEach(loc.rows.filter { $0.owner == o }) { r in
                            HStack(spacing: 3) { PieceIcon(owner: r.owner, type: r.type, size: 20); Text(r.label).font(Theme.ui(11)) }
                                .accessibilityElement(children: .combine)
                        }
                    }
                }
            }
            ForEach(Array(loc.power.enumerated()), id: \.offset) { _, l in
                Text(l).font(Theme.ui(12, .semibold).monospacedDigit()).foregroundStyle(Theme.brass)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// Owners in the order the rows come (the active power's units first), each once.
    private var owners: [String] {
        var seen = Set<String>()
        return loc.rows.map(\.owner).filter { seen.insert($0).inserted }
    }
}

/// The CPU turn summary (#294): when a human turn starts after CPU turns, what each CPU power bought, attacked, captured
/// and deployed, while the map draws those attacks as arrows and the deploys as markers. It floats over the map so the
/// arrows stay in view; a line with a place shows it on the map. Mirrors CpuSummaryCard in apps/web (lines from the engine).
struct CpuSummaryCard: View {
    let store: GameStore
    let summary: CpuSummaryVM
    /// The folded Duo's outer screen: smaller type and padding.
    var compact = false

    /// The width a layout gives the card (the map's framing and focus also keep clear of it).
    static func width(in size: CGSize, compact: Bool) -> CGFloat { compact ? min(300, size.width * 0.46) : min(340, max(260, size.width * 0.32)) }

    var body: some View {
        VStack(alignment: .leading, spacing: compact ? 4 : 6) {
            HStack(spacing: 8) {
                Text("CPU turns").font((compact ? Font.caption : .subheadline).weight(.semibold))
                    .accessibilityAddTraits(.isHeader)
                Spacer(minLength: 0)
                Button("Close") { store.send(["kind": "closeCpuSummary"]) }
                    .buttonStyle(.brass).font(compact ? .caption : .callout)
                    .accessibilityLabel("Close the CPU turn summary")
                    .accessibilityIdentifier("closeCpuSummary")
            }
            // as tall as its lines, up to what the layout allows; then it scrolls
            ViewThatFits(in: .vertical) {
                turns
                ScrollView { turns }.scrollBounceBehavior(.basedOnSize)
            }
        }
        .padding(compact ? 8 : 10)
        .foregroundStyle(Theme.text)
        .background(Theme.ink2.opacity(0.95), in: .rect(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(Theme.line.opacity(0.6)))
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("cpuSummary")
    }

    private var turns: some View {
        VStack(alignment: .leading, spacing: compact ? 6 : 8) {
            ForEach(summary.turns) { t in
                VStack(alignment: .leading, spacing: compact ? 1 : 2) {
                    HStack(spacing: 6) {
                        Circle().fill(Color(hex: t.color)).frame(width: compact ? 8 : 9, height: compact ? 8 : 9).accessibilityHidden(true)
                        Text("\(t.name), round \(t.round)").font((compact ? Font.caption2 : .caption).weight(.semibold)).foregroundStyle(Theme.dim)
                    }
                    .accessibilityElement(children: .combine)
                    .accessibilityAddTraits(.isHeader)
                    ForEach(t.lines) { l in line(l) }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private func line(_ l: CpuSummaryVM.Line) -> some View {
        let row = HStack(alignment: .firstTextBaseline, spacing: 6) {
            Image(systemName: Self.icon(l.kind)).font(compact ? .caption2 : .caption).foregroundStyle(Self.tint(l.result)).frame(width: compact ? 14 : 16)
                .accessibilityHidden(true)
            Text(l.text).font(compact ? .caption2 : .caption).multilineTextAlignment(.leading).fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
            if l.loc != nil { Image(systemName: "scope").font(Theme.ui(11)).foregroundStyle(Theme.dim).accessibilityHidden(true) }
        }
        .padding(.vertical, compact ? 2 : 3)
        if let loc = l.loc {
            // show the place on the map and select it, without starting a move (the VoiceOver route's select)
            Button { store.focus(on: loc); store.send(["kind": "routeSelect", "loc": loc]) } label: { row.frame(minHeight: compact ? 26 : 30).contentShape(.rect) }
                .buttonStyle(.plain)
                .accessibilityHint("Shows it on the map")
        } else {
            row
        }
    }

    static func icon(_ kind: String) -> String {
        ["buy": "hammer", "attack": "burst", "capture": "flag", "deploy": "shippingbox"][kind] ?? "circle.fill"
    }

    /// How the attack ended for the CPU (web: RESULT_CLASS): won is good; repelled, both destroyed or retreated is bad.
    static func tint(_ result: String?) -> Color {
        switch result {
        case "won": Theme.good
        case "lost", "draw", "retreated": Theme.bad
        default: Theme.dim
        }
    }
}
