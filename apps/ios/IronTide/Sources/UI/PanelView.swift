// The command panel: phase controls, attack planning and the selected territory. The same content is a
// side column in wide windows and a bottom drawer in narrow ones.
import SwiftUI

struct PanelView: View {
    let store: GameStore
    let game: GameVM
    /// Off where units are picked somewhere else, such as the cover screen's tray.
    var showsLocation = true
    /// Luck of the war and the last battle are report content; the cover screen keeps them in the war report.
    var showsReports = true
    /// Opens the war report sheet once the war is over.
    var onReport: (() -> Void)? = nil
    /// Only the questions waiting for an answer (victory pending, attack plan, which transport, which landing to
    /// shell): the folded Duo shows these alone over the map and keeps everything else in its strip.
    var promptsOnly = false
    @State private var reportWar: FinishedWar?

    var body: some View {
        VStack(spacing: 12) {
            if let winner = game.header.winner { winnerCard(winner) } else {
                if let pending = game.header.vpPending, !pending.isEmpty { pendingCard(pending) }
                if promptsOnly || !isMovePhase {
                    if let plan = game.panel.plan { planCard(plan) }
                    if let ask = game.panel.boardAsk { boardAskCard(ask) }
                }
                if promptsOnly { if game.hasCombatChoices { Card { combatChoices } } } else
                if isMovePhase {
                    // Whatever a tap brings up comes in below it (#228; web: App.tsx panel order). Fixed controls first,
                    // then the territory card, then what picking units adds, then the orders list, which grows.
                    phaseCard
                    if showsLocation, let loc = game.panel.location { locationCard(loc) }
                    if showsLocation, let route = game.route, !route.dest.isEmpty { Card { MoveDestinationsView(store: store, route: route) } }
                    if let plan = game.panel.plan { planCard(plan) }
                    if let ask = game.panel.boardAsk { boardAskCard(ask) }
                    if game.header.human, !(game.panel.unlanded ?? []).isEmpty || !(game.panel.moves ?? []).isEmpty { Card { unlandedAir; plannedOrders } }
                }
                else { phaseCard; if showsLocation, let loc = game.panel.location { locationCard(loc) } }
            }
            if showsReports, let luck = game.panel.luck, !luck.isEmpty {
                Card {
                    Text("LUCK OF THE WAR").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.dim)
                    ForEach(luck) { l in
                        HStack {
                            Circle().fill(store.color(l.power)).frame(width: 9, height: 9)
                            Text(l.name).font(Theme.ui(12))
                            Spacer()
                            Text("\(l.hits) hits / \(String(format: "%.1f", l.expected)) expected").font(Theme.ui(11)).foregroundStyle(Theme.dim)
                            Text("\(l.luck > 0.05 ? "+" : "")\(String(format: "%.1f", l.luck))").font(Theme.ui(12, .bold).monospacedDigit())
                                .foregroundStyle(l.luck > 0.05 ? Theme.hit : l.luck < -0.05 ? Theme.miss : Theme.dim)
                        }
                    }
                }
            }
            if showsReports, let r = game.panel.report {
                Card {
                    Text("LAST BATTLE · \(r.name)").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.dim)
                    ForEach(Array(r.lines.enumerated()), id: \.offset) { Text($0.element).font(Theme.ui(12)).foregroundStyle(Theme.dim) }
                }
            }
        }
        .foregroundStyle(Theme.text)
    }

    private var isMovePhase: Bool { ["combat_move", "noncombat"].contains(game.header.phase) }

    private func pendingCard(_ teams: [String]) -> some View {
        Card {
            Text("Victory pending end of round").font(Theme.ui(17, .semibold))
            Text("\(teams.joined(separator: " and ")) hold \(game.header.vpTarget) victory points. The round finishes first; they win only if they still hold the threshold when it ends.")
                .font(Theme.ui(13)).foregroundStyle(Theme.dim)
        }
    }

    private func winnerCard(_ winner: String) -> some View {
        Card {
            Text(winner == "draw" ? "A draw" : "\(winner) win!").font(Theme.ui(22, .bold))
            Text(game.header.winReason ?? "").foregroundStyle(Theme.dim)
            // only this war's own report: a hotseat war has none, and must not offer an older war's
            if let id = game.header.warId, let w = store.profile.war(id: id), w.html != nil {
                Button("Final war report") { reportWar = w }.buttonStyle(.brass)
            }
            if let onReport { Button("War report", action: onReport).buttonStyle(.brass) }
            Button("New game") { store.send(["kind": "quit"]) }.buttonStyle(.brassProminent)
            if game.online == nil, let id = game.header.warId, store.online.sharing.waitingWar == id, let label = store.online.sharing.label(of: id) {
                Text("This war (\(label)) hasn't been shared: you haven't answered for it.").font(Theme.ui(12)).foregroundStyle(Theme.dim)
                    .fixedSize(horizontal: false, vertical: true)
                Button("Choose for this war") { store.online.sharing.remind(id) }.buttonStyle(.brass)
                    .accessibilityLabel("Choose whether to share this war: \(label)")
            }
        }
        .fullScreenCover(item: $reportWar) { w in ReportDocumentView(title: "\(store.powerName(w.power)) war report", html: w.html ?? "") { reportWar = nil } }
    }

    // MARK: - Phase

    @ViewBuilder private var phaseCard: some View {
        // nothing to show (an online opponent's turn) would be an empty box
        if game.header.bot || game.header.canUndo || game.header.human { phaseCardBody }
    }

    private var phaseCardBody: some View {
        Card {
            if game.header.bot || game.header.canUndo { HStack {
                if game.header.bot { ProgressView().controlSize(.small); Text("\(game.header.name) is moving…").font(Theme.ui(12)).foregroundStyle(Theme.dim) }
                Spacer()
                if game.header.canUndo { Button("Undo", systemImage: "arrow.uturn.backward") { store.send(["kind": "undo"]) }.buttonStyle(.brass) }
            } }
            if game.header.human {
                if !game.panel.help.isEmpty { Text(game.panel.help).font(Theme.ui(13)).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true) }
                if let hint = game.panel.moveHint { MoveHintCard(hint: hint) }
                controls
            }
        }
    }

    @ViewBuilder private var controls: some View {
        switch game.header.phase {
        case "research": research
        case "purchase": if let shop = game.panel.shop { purchase(shop) }
        case "combat": VStack(alignment: .leading, spacing: 8) { combat; plannedOrders }
        case "deploy": VStack(alignment: .leading, spacing: 8) { if let d = game.panel.deploy { deploy(d) }; plannedOrders }
        default: moves // planned orders and aircraft to land sit below the territory card (body)
        }
    }

    private var research: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 110))], spacing: 8) {
            ForEach(game.panel.research ?? []) { r in
                Button { store.send(["kind": "research", "attempts": r.n]) } label: { Text(r.title).frame(maxWidth: .infinity) }
                    .buttonStyle(.brass).disabled(!r.enabled).advanceBusy(store.advancing)
            }
        }
    }

    private func purchase(_ shop: PanelVM.Shop) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Button { store.send(["kind": "endPhase"]) } label: { Text("Done buying").frame(maxWidth: .infinity) }.buttonStyle(.brassProminent)
                .advanceBusy(store.advancing)
            Text("Bought \(shop.reserve) of \(shop.capacity) · \(shop.room) more can be deployed").font(Theme.ui(12)).foregroundStyle(Theme.dim)
            ForEach(shop.rows) { row in
                // wide: one line; in a narrow card (the folded Duo's) the stepper drops under the name
                let step = stepper(count: row.count, minus: row.count > 0, plus: row.canBuy, name: row.label,
                                   down: { store.send(["kind": "unbuy", "unit": row.unit]) }, up: { store.send(["kind": "buy", "unit": row.unit]) })
                let name = VStack(alignment: .leading, spacing: 0) {
                    Text(row.label).font(Theme.ui(15, .medium))
                    Text("\(row.cost)\(Coin.glyph) · \(row.stats)").font(Theme.ui(11)).foregroundStyle(Theme.dim)
                }
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 8) { PieceIcon(owner: game.header.active, type: row.unit); name.fixedSize(); Spacer(minLength: 4); step }
                    VStack(alignment: .leading, spacing: 4) {
                        HStack(spacing: 8) { PieceIcon(owner: game.header.active, type: row.unit); name }
                        HStack { Spacer(minLength: 0); step }
                    }
                }
            }
            Text("Industrial facilities").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.dim).padding(.top, 6)
            ForEach(shop.facilities) { f in
                HStack {
                    Button(f.name) { store.focus(on: f.id) }.buttonStyle(.plain).font(Theme.ui(15))
                    Spacer()
                    Text(f.capacity).font(Theme.ui(12).monospacedDigit()).foregroundStyle(f.damage > 0 ? Theme.bad : Theme.dim)
                    if f.damage > 0 { Button { store.send(["kind": "repair", "at": f.id, "points": f.repair]) } label: { Text("Repair \(f.repair)\(Coin.glyph)") }.buttonStyle(.brass).disabled(f.repair < 1) }
                }
            }
            // bought now, placed in the deploy phase; one not placed is refunded at the end of the turn (#226)
            HStack {
                VStack(alignment: .leading, spacing: 0) {
                    Text("New facility").font(Theme.ui(15, .medium))
                    Text("\(shop.buildCost)\(Coin.glyph) · placed in deploy").font(Theme.ui(11)).foregroundStyle(Theme.dim)
                    if let why = shop.facilityNote, shop.facilityCount == 0, why != "Costs \(shop.buildCost) credits" { Text(why).font(Theme.ui(11)).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true) }
                }
                Spacer(minLength: 4)
                stepper(count: shop.facilityCount, minus: shop.facilityCount > 0, plus: shop.canBuyFacility, name: "facilities",
                        down: { store.send(["kind": "unbuyFacility"]) }, up: { store.send(["kind": "buyFacility"]) })
            }
        }
    }

    private func stepper(count: Int, minus: Bool, plus: Bool, name: String, down: @escaping () -> Void, up: @escaping () -> Void) -> some View {
        HStack(spacing: 6) {
            Button(action: down) { Image(systemName: "minus").frame(width: 18) }.buttonStyle(.brass).disabled(!minus).accessibilityLabel("Fewer \(name)")
            Text("\(count)").font(Theme.ui(15, .semibold).monospacedDigit()).frame(minWidth: 22)
            Button(action: up) { Image(systemName: "plus").frame(width: 18) }.buttonStyle(.brass).disabled(!plus).accessibilityLabel("More \(name)")
        }
    }

    private var combat: some View {
        VStack(alignment: .leading, spacing: 8) {
            let battles = game.panel.battles ?? []
            if battles.isEmpty { Text("No battles pending.").font(Theme.ui(12)).foregroundStyle(Theme.dim) }
            ForEach(battles) { b in
                Button { store.focus(on: b.loc); store.send(["kind": "openBattle", "loc": b.loc]) } label: {  // battles open freely; fighting waits until a ship that could shell two landings is told which
                    VStack(alignment: .leading, spacing: 4) {
                        HStack { Text(b.name).font(Theme.ui(15, .bold)); Spacer(); if let w = b.win { Text("\(Int((w * 100).rounded()))% win").foregroundStyle(w > 0.5 ? Theme.good : Theme.bad) } }
                        Text("\(b.attackers)  vs  \(b.defenders)").font(Theme.ui(12)).foregroundStyle(Theme.dim).multilineTextAlignment(.leading)
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 6)
                }.buttonStyle(.brass)
            }
            combatChoices
            Button { store.send(["kind": "endPhase"]) } label: { Text(battles.isEmpty ? "Continue" : "Resolve battles first").frame(maxWidth: .infinity) }
                .buttonStyle(.brassProminent).disabled(!battles.isEmpty).advanceBusy(store.advancing)
        }
    }

    private func deploy(_ d: PanelVM.Deploy) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            if d.types.isEmpty, d.facility == nil { Text("Nothing in reserve.").font(Theme.ui(12)).foregroundStyle(Theme.dim) }
            if let f = d.facility { facilityPlacing(f) }
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 140))], spacing: 10) {
                ForEach(d.types) { t in
                    Button { store.send(["kind": "deployType", "unit": t.unit]) } label: {
                        HStack(spacing: 8) {
                            PieceIcon(owner: game.header.active, type: t.unit, size: 26)
                            // count under the name: side by side, "Transport" was cut off in a two-column panel
                            VStack(alignment: .leading, spacing: 0) {
                                Text(t.label).font(Theme.ui(15, .semibold)).lineLimit(1).minimumScaleFactor(0.8)
                                Text("×\(t.count)").font(Theme.ui(12, .semibold).monospacedDigit()).foregroundStyle(t.selected ? Theme.brass : Theme.dim)
                            }
                            Spacer(minLength: 0)
                        }
                        .padding(.horizontal, 10).frame(maxWidth: .infinity, minHeight: 50)
                        .background(t.selected ? Theme.wash : Theme.ink3, in: .rect(cornerRadius: 10))
                        .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(t.selected ? Theme.brass : Theme.line, lineWidth: t.selected ? 2.5 : 1))
                        .overlay(alignment: .topTrailing) {
                            if t.selected {
                                Image(systemName: "checkmark.circle.fill").font(Theme.ui(20)).foregroundStyle(Theme.brassInk, Theme.brass).offset(x: 6, y: -6)
                            }
                        }
                    }.buttonStyle(.plain).accessibilityLabel("\(t.label), \(t.count)").accessibilityAddTraits(t.selected ? .isSelected : [])
                }
            }
            if let sel = d.selected {
                HStack(spacing: 10) {
                    PieceIcon(owner: game.header.active, type: sel.unit, size: 24)
                    VStack(alignment: .leading, spacing: 1) {
                        Text("Deploying \(sel.label)").font(Theme.ui(15, .semibold))
                        Text("\(sel.count) left in reserve").font(Theme.ui(12)).foregroundStyle(Theme.brass)
                    }
                    Spacer()
                }
                .padding(10).background(Theme.brass.opacity(0.14), in: .rect(cornerRadius: 9))
                .overlay(RoundedRectangle(cornerRadius: 9).strokeBorder(Theme.brass.opacity(0.6)))
                ForEach(d.options) { o in deployRow(o, ship: sel.ship) }
            }
            EndTurnButton(title: "End turn", warning: nil) { store.send(["kind": "endPhase"]) }.advanceBusy(store.advancing)
        }
    }

    /// A facility bought this turn: choose it, then a territory (here or on the map). Web: App.tsx deploy panel.
    private func facilityPlacing(_ f: PanelVM.DeployFacility) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Button { store.send(["kind": "toggleBuild"]) } label: {
                Label("Facility ×\(f.count)", systemImage: "building.2").font(Theme.ui(15, .semibold)).frame(maxWidth: .infinity, minHeight: 40)
            }
            .buttonStyle(.brass(on: f.placing)).accessibilityAddTraits(f.placing ? .isSelected : [])
            if f.placing {
                if f.sites.isEmpty { Text("No territory can take a facility now. It is refunded when you end the turn.").font(Theme.ui(12)).foregroundStyle(Theme.dim) }
                ForEach(f.sites) { site in
                    Button { store.focus(on: site.id); store.send(["kind": "placeFacility", "at": site.id]) } label: {
                        HStack { Text(site.name).font(Theme.ui(15)); Spacer(); Text("income \(site.income)").font(Theme.ui(12)).foregroundStyle(Theme.dim); Text("Place ›").font(Theme.ui(12, .semibold)) }
                            .frame(minHeight: 36)
                    }.buttonStyle(.brass)
                }
            }
        }
    }

    private func pips(_ o: PanelVM.DeployOption) -> some View {
        let count = Text("\(o.left) of \(o.of) left").font(Theme.ui(12).monospacedDigit()).foregroundStyle(Theme.dim).fixedSize()
        // the dots are dropped where they would squeeze the count onto two lines (folded Duo)
        return ViewThatFits(in: .horizontal) {
            HStack(spacing: 8) {
                HStack(spacing: 3) { ForEach(0..<min(o.of, 12), id: \.self) { i in Circle().fill(i < o.left ? Theme.brass : Theme.line).frame(width: 6, height: 6) } }
                count
            }
            count
        }.accessibilityElement(children: .ignore).accessibilityLabel("\(o.left) of \(o.of) left")
    }

    @ViewBuilder private func deployRow(_ o: PanelVM.DeployOption, ship: Bool) -> some View {
        if ship {
            VStack(alignment: .leading, spacing: 6) {
                HStack { Text(o.name).font(Theme.ui(15, .semibold)); Spacer(); pips(o) }
                if !o.seas.isEmpty {
                    FlowRow(spacing: 6) {
                        ForEach(o.seas) { z in
                            Button { store.send(["kind": "deployAt", "hub": o.hub, "sea": z.id]) } label: {
                                // an SF Symbol: the ⚓ character drew as a missing-glyph box
                                Label("\(z.name)" + (z.reason.map { " · \($0)" } ?? ""), systemImage: "water.waves").font(Theme.ui(12))
                            }.buttonStyle(.brass).disabled(!o.ok || !z.ok)
                        }
                    }
                }
                if let r = o.reason { Text(r).font(Theme.ui(12)).foregroundStyle(Theme.dim) }
            }
            .padding(10).background(Theme.ink2, in: .rect(cornerRadius: 10))
            .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(Theme.line, style: StrokeStyle(lineWidth: 1, dash: o.ok ? [] : [4, 3])))
            .opacity(o.ok ? 1 : 0.55)
        } else {
VStack(alignment: .leading, spacing: 6) {
            Button { store.send(["kind": "deployAt", "hub": o.hub]) } label: {
                HStack {
                    Text(o.name).font(Theme.ui(15, .semibold))
                    Spacer()
                    if o.ok { pips(o); Text("Place ›").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.brass) }
                    else if let r = o.reason { Text(r).font(Theme.ui(12)).foregroundStyle(Theme.dim).multilineTextAlignment(.trailing) }
                }
                .padding(.horizontal, 12).frame(maxWidth: .infinity, minHeight: 48)
                .background(Theme.ink2, in: .rect(cornerRadius: 10))
                .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(Theme.line, style: StrokeStyle(lineWidth: 1, dash: o.ok ? [] : [4, 3])))
                .contentShape(.rect)
            }.buttonStyle(.plain).disabled(!o.ok).opacity(o.ok ? 1 : 0.55)
            if !o.seas.isEmpty {
                FlowRow(spacing: 6) {
                    ForEach(o.seas) { z in
                        Button { store.send(["kind": "deployAt", "hub": o.hub, "sea": z.id]) } label: {
                            Label("On a carrier in \(z.name)" + (z.reason.map { " · \($0)" } ?? ""), systemImage: "water.waves").font(Theme.ui(12))
                        }.buttonStyle(.brass).disabled(!o.ok || !z.ok)
                    }
                }
            }
            }
        }
    }

    /// Shelling targets to pick and bombing-raid results: shared by the panel and the folded cover.
    @ViewBuilder private var combatChoices: some View {
            ForEach(game.panel.bombard ?? []) { c in
                VStack(alignment: .leading, spacing: 4) {
                    Text("\(c.ship) can shell only one landing. Choose which, before any battle is fought:").font(Theme.ui(12)).foregroundStyle(Theme.dim)
                    HStack { ForEach(c.options) { o in Button(o.name) { store.send(["kind": "bombardTarget", "shipId": c.shipId, "loc": o.loc]) }.buttonStyle(.brass(on: c.pick == o.loc)) } }
                }
            }
            ForEach(game.panel.raidLog ?? []) { r in
                VStack(alignment: .leading, spacing: 2) {
                    Text("Bombing raid on \(r.name)").font(Theme.ui(12, .bold))
                    Text(r.text).font(Theme.ui(12)).foregroundStyle(r.lost ? Theme.bad : Theme.dim)
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
    }

    private var moves: some View {
        VStack(alignment: .leading, spacing: 8) {
            // only aircraft no carrier can save may be given up; while one can still be caught the engine refuses to end (R042-16)
            let lose = game.panel.landing?.lose ?? 0
            EndTurnButton(title: game.header.phase == "combat_move" ? "Go to combat" : "Finish moves",
                          warning: lose == 0 ? nil : "Yes, lose \(lose) aircraft") { store.send(["kind": "endPhase"]) }
                .advanceBusy(store.advancing)
            if showsLocation, let route = game.route { MoveRouteView(store: store, route: route, selected: game.map.selected) }
        }
    }

    @ViewBuilder private var unlandedAir: some View {
        let unlanded = game.panel.unlanded ?? []
        if !unlanded.isEmpty {
            VStack(alignment: .leading, spacing: 4) {
                Text("Aircraft still to land").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.bad)
                Text(game.panel.landing?.catchFirst ?? "No carrier can catch these aircraft. Fly them to a safe landing first, or they are lost.").font(Theme.ui(11)).foregroundStyle(Theme.dim)
                ForEach(Array(unlanded.enumerated()), id: \.offset) { _, u in
                    Button { store.focus(on: u.loc); store.tap(u.loc) } label: { Label(u.text, systemImage: "exclamationmark.triangle").font(Theme.ui(12)) }.buttonStyle(.plain)
                }
            }
        }
    }

    /// Every cancellable order of this phase; the × removes it (and any order that depended on it).
    /// A transport's load, sail and unload orders sit together in one framed trip.
    @ViewBuilder private var plannedOrders: some View {
        if let moves = game.panel.moves, !moves.isEmpty {
            VStack(alignment: .leading, spacing: 4) {
                Text("Planned orders").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.dim)
                ForEach(orderBlocks(moves), id: \.id) { block in
                    if let trip = block.trip {
                        VStack(alignment: .leading, spacing: 4) {
                            Label(trip, systemImage: "ferry").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.brass)
                            Text("Cancelling a step cancels the steps after it").font(Theme.ui(11)).foregroundStyle(Theme.dim)
                            ForEach(block.moves) { orderRow($0) }
                        }
                        .padding(6)
                        .overlay(alignment: .leading) { Rectangle().fill(Theme.brass).frame(width: 3) }
                        .background(Theme.brass.opacity(0.08), in: .rect(cornerRadius: 8))
                    } else if let assault = block.assault {
                        VStack(alignment: .leading, spacing: 4) {
                            Label(assault, systemImage: "scope").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.bad)
                            Button("Cancel all \(block.moves.count) attack orders", systemImage: "xmark.circle") {
                                store.send(["kind": "cancelOrder", "indices": block.moves.map(\.index)])
                            }
                            .buttonStyle(.brass).font(Theme.ui(12))
                            ForEach(block.moves) { orderRow($0) }
                        }
                        .padding(6)
                        .overlay(alignment: .leading) { Rectangle().fill(Theme.bad).frame(width: 3) }
                        .background(Theme.assaultWash, in: .rect(cornerRadius: 8))
                    } else {
                        ForEach(block.moves) { orderRow($0) }
                    }
                }
            }
        }
    }

    private struct OrderBlock: Identifiable { let id: String; let trip: String?; var assault: String? = nil; let moves: [PanelVM.Move] }
    /// Consecutive orders of one trip become one block; the engine already lists a trip's orders together.
    private func orderBlocks(_ moves: [PanelVM.Move]) -> [OrderBlock] {
        var out: [OrderBlock] = []
        for m in moves {
            if let t = m.trip, let last = out.last, last.trip == t {
                out[out.count - 1] = OrderBlock(id: last.id, trip: t, moves: last.moves + [m])
            } else if let a = m.assault, let last = out.last, last.assault == a {
                out[out.count - 1] = OrderBlock(id: last.id, trip: nil, assault: a, moves: last.moves + [m])
            } else { out.append(OrderBlock(id: "\(m.index)", trip: m.trip, assault: m.assault, moves: [m])) }
        }
        return out
    }

    private func orderRow(_ m: PanelVM.Move) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                if m.step > 0 { Text("\(m.step)").font(Theme.ui(11, .bold)).frame(width: 20, height: 20).background(Theme.brass.opacity(0.35), in: .circle) }
                VStack(alignment: .leading, spacing: 1) { Text(m.text).font(Theme.ui(12)); Text(m.sub).font(Theme.ui(11)).foregroundStyle(Theme.dim) }
                Spacer(minLength: 0)
                Button { store.send(["kind": "cancelOrder", "index": m.index]) } label: { Image(systemName: "xmark.circle.fill").font(Theme.ui(20)).frame(minWidth: 44, minHeight: 44) }
                    .buttonStyle(.plain).foregroundStyle(Theme.dim)
                    .accessibilityLabel("Cancel \(m.text), \(m.sub)")
            }
            if let odds = m.odds { OddsBar(odds: odds).padding(.bottom, 6) }
        }
        .padding(.horizontal, 8).background(Theme.ink.opacity(0.5), in: .rect(cornerRadius: 8))
    }

    // MARK: - Which transport

    private func boardAskCard(_ ask: PanelVM.BoardAsk) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Load onto which transport?").font(Theme.ui(17, .semibold))
            Text("\(ask.cargo) into \(ask.name)").font(Theme.ui(12))
            ForEach(ask.options) { o in
                Button { store.send(["kind": "boardPick", "transportId": o.id]) } label: { Text(o.text).frame(maxWidth: .infinity, minHeight: 44, alignment: .leading) }.buttonStyle(.brass)
            }
            Button("Cancel") { store.send(["kind": "boardCancel"]) }.buttonStyle(.brass)
        }
        .foregroundStyle(Theme.paperInk)
        .padding(14)
        .background(Theme.paper, in: .rect(cornerRadius: 12))
    }

    // MARK: - Attack plan

    private func planCard(_ plan: PanelVM.Plan) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            if let r = plan.raid {
                Text("Bombers over \(plan.name)").font(Theme.ui(17, .semibold))
                if r.canFight {
                    VStack(spacing: 6) {
                        Button("Bombing raid on the facility") { store.send(["kind": "planMission", "raid": true]) }.buttonStyle(.brass(on: r.on)).frame(maxWidth: .infinity)
                        Button("Attack the defenders") { store.send(["kind": "planMission", "raid": false]) }.buttonStyle(.brass(on: !r.on)).frame(maxWidth: .infinity)
                    }
                }
                if r.on {
                    Text("Strategic bombing raid on the industrial facility (capacity \(r.capacity)/\(r.max)\(r.damage > 0 ? ", \(r.damage) damage already" : "")).").font(Theme.ui(12))
                    Text(r.guns > 0 ? "Warning: \(r.flak)" : r.flak).font(Theme.ui(11))
                    Text(plan.army).font(Theme.ui(12))
                    HStack {
                        Button { store.send(["kind": "planConfirm"]) } label: { Text("Launch bombing raid").frame(maxWidth: .infinity) }.buttonStyle(.brassProminent)
                        Button("Cancel") { store.send(["kind": "planCancel"]) }.buttonStyle(.brass)
                    }
                }
            }
            if plan.raid?.on != true {
            Text("Attack \(plan.name)").font(Theme.ui(17, .semibold))
            if let note = plan.costNote { Text(note).font(Theme.ui(11)).foregroundStyle(Theme.brass) }
            if plan.soloHint == true { Text("Want to bomb the facility instead? Bombers raid only when sent on their own: send the bombers separately to choose a bombing raid.").font(Theme.ui(11)) }
            if plan.seaFirst == true { Text("Enemy ships hold this sea zone. The sea battle is fought first; the troops land only if you win it, and the transports and everything aboard sink if you lose.").font(Theme.ui(11)) }
            Text(plan.army).font(Theme.ui(12))
            if let odds = plan.odds { OddsBar(odds: odds).padding(8).background(Theme.ink, in: .rect(cornerRadius: 8)) }
            ForEach(plan.odds?.notes ?? [], id: \.self) { Text($0).font(Theme.ui(11)).foregroundStyle(Theme.brass) }
            if !plan.legal { Text("That attack isn't legal.").font(Theme.ui(12)) }
            if plan.order.count > 1 {
                Text("Losses are taken left to right. Tap a unit to move it earlier.").font(Theme.ui(11))
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack { ForEach(plan.order) { o in
                        Button(o.label) { store.send(["kind": "planOrder", "unit": o.unit]) }.buttonStyle(.brass)
                    } }
                }
            }
            Toggle("Keep one land unit alive (dies last)", isOn: Binding(get: { plan.keepLand }, set: { store.send(["kind": "keepLand", "on": $0]) }))
                .font(Theme.ui(12)).tint(Theme.good)
            HStack {
                Button { store.send(["kind": "planConfirm"]) } label: { Text("Confirm attack").frame(maxWidth: .infinity) }.buttonStyle(.brassProminent).disabled(!plan.legal)
                Button("Cancel") { store.send(["kind": "planCancel"]) }.buttonStyle(.brass)
            }
            }
        }
        .foregroundStyle(Theme.paperInk)
        .padding(14)
        .background(Theme.paper, in: .rect(cornerRadius: 12))
    }

    // MARK: - Territory

    private func locationCard(_ loc: PanelVM.Location) -> some View {
        Card {
            VStack(alignment: .leading, spacing: 2) {
                HStack {
                    Circle().fill(store.color(game.map.owners[loc.id] ?? "N")).frame(width: 9, height: 9)
                    Text(loc.name).font(Theme.ui(17, .semibold))
                    Spacer()
                    Button("Close", systemImage: "xmark") { store.tap(nil) }.labelStyle(.iconOnly).foregroundStyle(Theme.dim)
                }
                Text(loc.subtitle).font(Theme.ui(12)).foregroundStyle(Theme.dim)
                ForEach(loc.barriers, id: \.self) { Label($0, systemImage: "mountain.2").font(Theme.ui(11)).foregroundStyle(Theme.dim) }
            }
            if loc.rows.isEmpty { Text("No units.").font(Theme.ui(12)).foregroundStyle(Theme.dim) }
            ForEach(loc.power, id: \.self) { Text($0).font(Theme.ui(13, .semibold)).foregroundStyle(Theme.brass) }
            ForEach(loc.rows) { row in
                HStack(spacing: 8) {
                    PieceIcon(owner: row.owner, type: row.type)
                    VStack(alignment: .leading, spacing: 0) {
                        Text(row.label).font(Theme.ui(15, .medium))
                        Text([row.stats, row.detail].filter { !$0.isEmpty }.joined(separator: " · ")).font(Theme.ui(11)).foregroundStyle(Theme.dim)
                    }
                    Spacer(minLength: 4)
                    if row.movable {
                        stepper(count: row.selected, minus: row.selected > 0, plus: row.selected < row.max, name: row.label,
                                down: { store.send(["kind": "bump", "key": row.key, "delta": -1]) }, up: { store.send(["kind": "bump", "key": row.key, "delta": 1]) })
                    }
                }
                .opacity(row.mine ? 1 : 0.75)
            }
            if !loc.autoLoad.isEmpty {
                VStack(alignment: .leading, spacing: 4) {
                    Label("Auto-load transport", systemImage: "ferry").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.brass)
                    ForEach(loc.autoLoad) { o in
                        Button { store.send(["kind": "autoLoad", "transportId": o.transportId, "option": o.optionId]) } label: {
                            VStack(alignment: .leading, spacing: 0) {
                                Text("Load \(o.text)").font(Theme.ui(15))
                                Text((o.shores > 1 ? "calls at \(o.shores) shores" : "from \(o.fromName)") + (o.cost > 0 ? " · costs \(o.cost) movement" : "")).font(Theme.ui(11)).foregroundStyle(Theme.dim)
                            }.frame(maxWidth: .infinity, alignment: .leading).frame(minHeight: 44)
                        }.buttonStyle(.brass)
                    }
                    Text("A transport loads free from one shore per sea zone; each extra shore costs 1 movement. It unloads into one territory.").font(Theme.ui(11)).foregroundStyle(Theme.dim)
                }
            }
            if loc.canSelect {
                HStack {
                    Button("Select all") { store.send(["kind": "selectAll"]) }.buttonStyle(.brass)
                    Button("Clear") { store.send(["kind": "clearPick"]) }.buttonStyle(.brass).disabled(loc.picked == 0)
                    if loc.ukAvailable { Button("Imperial shipping") { store.send(["kind": "ukMode"]) }.buttonStyle(.brass(on: loc.ukOn)) }
                }
            }
            if loc.picked > 0 { Text("\(loc.picked) selected").font(Theme.ui(12)).foregroundStyle(Theme.brass) }
        }
    }
}

/// Ends a phase; asks for a second tap when doing so would lose or strand something.
struct EndTurnButton: View {
    let title: String
    let warning: String?
    let action: () -> Void
    @State private var asking = false

    var body: some View {
        if asking, let warning {
            HStack {
                Button(warning) { asking = false; action() }.buttonStyle(.brass).foregroundStyle(Theme.bad)
                Button("Go back") { asking = false }.buttonStyle(.brass)
            }
        } else {
            Button { if warning == nil { action() } else { asking = true } } label: { Text(title).frame(maxWidth: .infinity) }.buttonStyle(.brassProminent)
        }
    }
}

extension View {
    /// An advance button (Done buying, Go to combat, End turn, research) while the last advance is on its way to the
    /// server: it stays focusable and tappable (the bridge ignores the extra taps), is dimmed, and VoiceOver reads
    /// "Waiting for server" with it. GameView also announces it once. Web: busyAttrs in apps/web/src/TurnPanel.tsx.
    func advanceBusy(_ busy: Bool) -> some View {
        opacity(busy ? 0.6 : 1)
            .accessibilityValue(busy ? Text("Waiting for server") : Text(verbatim: ""))
    }
}

/// Move-phase coach: numbered steps with the current one lit and what the map highlights mean (web: MoveHint in
/// apps/web/src/TurnPanel.tsx; the words come from the engine's moveHint). Collapses to one line; the choice is remembered.
struct MoveHintCard: View {
    let hint: PanelVM.MoveHint
    @AppStorage("moveHintOpen") private var open = true

    var body: some View {
        if !open {
            Button { open = true } label: {
                HStack {
                    Text("\(hint.step). \(hint.steps.indices.contains(hint.step - 1) ? hint.steps[hint.step - 1] : "")").font(Theme.ui(13, .medium)).foregroundStyle(Theme.text).multilineTextAlignment(.leading)
                    Spacer(minLength: 6)
                    Text("Help").font(Theme.ui(12, .semibold)).foregroundStyle(Theme.brass)
                }.frame(minHeight: 36)
            }.buttonStyle(.plain)
        } else {
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(hint.title).font(Theme.ui(13, .semibold))
                    Spacer()
                    Button("Hide") { open = false }.font(Theme.ui(12)).buttonStyle(.brass)
                }
                ForEach(Array(hint.steps.enumerated()), id: \.offset) { i, t in
                    HStack(alignment: .firstTextBaseline, spacing: 6) {
                        Text("\(i + 1).").foregroundStyle(i + 1 == hint.step ? Theme.brass : Theme.dim)
                        Text(t).foregroundStyle(i + 1 == hint.step ? Theme.text : Theme.dim).fontWeight(i + 1 == hint.step ? .semibold : .regular)
                    }.font(Theme.ui(13)).fixedSize(horizontal: false, vertical: true)
                }
                Divider().overlay(Theme.line)
                ForEach(hint.legend) { l in
                    HStack(spacing: 8) {
                        RoundedRectangle(cornerRadius: 3).fill(swatchFill(l.kind))
                            .overlay(RoundedRectangle(cornerRadius: 3).strokeBorder(swatch(l.kind), style: StrokeStyle(lineWidth: 2, dash: l.kind == "tgt" ? [4, 2] : [])))
                            .frame(width: 22, height: 14)
                        Text(l.text).font(Theme.ui(12)).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
                    }
                    // all three lines always, so the help keeps its height (#228); the ones not on the map yet are dimmed
                    .opacity(l.on == false ? 0.35 : 1)
                    .accessibilityHidden(l.on == false)
                }
                Text(hint.note).font(Theme.ui(12)).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
            }
            .padding(10)
            .background(Theme.ink2, in: .rect(cornerRadius: 8))
            .overlay(alignment: .leading) { Rectangle().fill(Theme.brass).frame(width: 3) }
            .clipShape(.rect(cornerRadius: 8))
        }
    }

    // the same colours the map uses for these highlights (MapRenderer)
    private func swatch(_ k: String) -> Color { k == "src" ? Color(hex: "#1f9c58") : k == "tgt" ? Color(hex: "#d98a12") : .white }
    private func swatchFill(_ k: String) -> Color { k == "tgt" ? Color(hex: "#ffd36b").opacity(0.55) : Color(hex: "#dcd0ae") }
}
