// The layout for the foldable's small outer screen, held sideways. The screen is never split between the map and
// a panel: a map phase (deploy, moves, combat) keeps the whole map with one command strip under the thumbs, and a
// decision phase (purchase, research, the end of the war) takes the whole screen, with the map one tap away.
// Questions that need an answer mid-move (attack plan, boarding, which landing to shell) float over the map.
import SwiftUI

struct CoverView: View {
    let store: GameStore
    let game: GameVM
    let home: String?
    let orderOwner: String?
    @Binding var sheet: GameView.Sheet?
    /// RootView: something covers the game, so the status menu (war records, chat, settings) is not drawn (GameView.barCovered).
    var barCovered = false
    @State private var topRowSize: CGSize = .zero
    /// The player looked at the map during a full-screen phase.
    @State private var peekMap = false
    /// Orders and full details for the selected place, in a sheet.
    @State private var details = false
    @State private var promptHeight: CGFloat = 0

    private var h: Header { game.header }
    /// Purchase, research and the end of the war take the whole screen.
    private var decisionPhase: Bool { h.winner != nil || (h.human && ["research", "purchase"].contains(h.phase)) }
    /// Placing a bought facility (deploy): the map is what the player needs.
    private var building: Bool { game.panel.deploy?.facility?.placing ?? false }
    /// What the CPU did before this turn (#294), while its card is open. The map stays up under it, even in a decision
    /// phase: its arrows and deploy markers are the point. Closing it brings the purchase (or research) screen back.
    private var summary: CpuSummaryVM? { game.cpuSummary.flatMap { $0.turns.isEmpty ? nil : $0 } }
    private var fullScreen: Bool { decisionPhase && !peekMap && !building && summary == nil }
    /// Something waiting for an answer that the strip can't hold.
    private var prompting: Bool {
        !fullScreen && (game.deciding || game.hasCombatChoices || !(h.vpPending ?? []).isEmpty)
    }
    private var tray: PanelVM.Location? { game.moveTray }

    var body: some View {
        GeometryReader { geo in
            let safe = geo.safeAreaInsets
            let promptWidth = min(380, geo.size.width * 0.55)
            let summaryWidth = CpuSummaryCard.width(in: geo.size, compact: true)
            let covered = UIEdgeInsets(top: safe.top + 60, left: safe.leading + (summary != nil ? summaryWidth + 16 : 0), bottom: safe.bottom + CoverStrip.height + 16,
                                       right: safe.trailing + (prompting ? promptWidth + 8 : 0))
            ZStack {
                MapView(store: store, vm: game.map, covered: covered, focus: store.focus, home: home, orderOwner: orderOwner)
                    .ignoresSafeArea()

                if fullScreen {
                    Theme.ink.ignoresSafeArea()
                    CoverDecision(store: store, game: game, onReport: { sheet = .report })
                        .padding(.top, 60).padding(.bottom, CoverStrip.height + 16).padding(.horizontal, 8)
                        .transition(.opacity)
                }

                VStack(spacing: 8) {
                    if barCovered && topRowSize != .zero {
                        Color.clear.frame(width: topRowSize.width, height: topRowSize.height).accessibilityHidden(true).allowsHitTesting(false)
                    } else {
                        topRow.onGeometryChange(for: CGSize.self) { $0.size } action: { topRowSize = $0 }
                    }
                    Spacer(minLength: 0)
                    if !fullScreen { mapExtras.frame(maxWidth: .infinity, alignment: .leading).padding(.trailing, prompting ? promptWidth + 8 : 0) }
                    CoverStrip(store: store, game: game, onOrders: { details = true })
                }
                .padding(8)

                // the CPU turn summary (#294): compact, under the status chip on the leading side, ending above the place
                // chip a line's tap brings up and the strip, so it scrolls rather than covering them
                if let summary {
                    CpuSummaryCard(store: store, summary: summary, compact: true)
                        .frame(width: summaryWidth)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                        .padding(.leading, 8)
                        .padding(.top, (topRowSize == .zero ? 44 : topRowSize.height) + 16)
                        .padding(.bottom, CoverStrip.height + 16 + 48)
                        .transition(.move(edge: .leading).combined(with: .opacity))
                }

                if prompting {
                    ScrollView {
                        PanelView(store: store, game: game, showsLocation: false, showsReports: false, promptsOnly: true)
                            .padding(8)
                            .background(GeometryReader { g in Color.clear.preference(key: PromptHeightKey.self, value: g.size.height) })
                    }
                    .onPreferenceChange(PromptHeightKey.self) { promptHeight = $0 }
                    .scrollBounceBehavior(.basedOnSize)
                    // Ends 16 pt above the strip (which sits 8 pt off the bottom), so a long plan scrolls instead of covering it.
                    .frame(width: promptWidth, height: min(promptHeight, geo.size.height - safe.top - 60 - CoverStrip.height - 24))
                    .background(Theme.ink2.opacity(0.94), in: .rect(cornerRadius: 14))
                    .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(Theme.line.opacity(0.6)))
                    .padding(.trailing, 8 + safe.trailing).padding(.top, safe.top + 60)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topTrailing)
                    .transition(.move(edge: .trailing))
                }
            }
            .foregroundStyle(Theme.text)
            .animation(.snappy, value: fullScreen)
            .animation(.snappy, value: prompting)
        }
        .onChange(of: h.phase) { peekMap = false }
        .sheet(isPresented: $details) { detailsSheet }
    }

    // MARK: - Top: one status chip, and the way back from the map in a full-screen phase

    private var topRow: some View {
        HStack(spacing: 8) {
            Menu {
                Button("War report", systemImage: "chart.bar.xaxis") { sheet = .report }
                Button("War diary", systemImage: "book.closed") { sheet = .diary }
                Button(game.chat.unread > 0 ? "Chat (\(game.chat.unread) new)" : "Chat", systemImage: "bubble.left.and.bubble.right") { sheet = .chat }
                Button("Settings", systemImage: "gearshape") { sheet = .settings }
            } label: { statusChip }
            .accessibilityLabel("\(h.name), \(h.phaseLabel). War report, war diary, chat and settings")
            if store.online.sendFailed {
                Button("Retry") { store.online.retry() }.font(Theme.ui(12, .bold)).buttonStyle(.brass)
            }
            Spacer(minLength: 0)
            if decisionPhase, !building {
                Button(fullScreen ? "Map" : "Back to \(h.winner != nil ? "the result" : h.phaseLabel.lowercased())", systemImage: fullScreen ? "map" : "chevron.backward") {
                    // with the CPU turn summary open, going back to the phase closes it (it is what keeps the map up)
                    if summary != nil, !peekMap { store.send(["kind": "closeCpuSummary"]) } else { withAnimation(.snappy) { peekMap.toggle() } }
                }
                .buttonStyle(.brass)
            }
        }
    }

    /// Who, credits and phase on one line; round, victory points and the online turn limit on the second.
    private var statusChip: some View {
        let online = game.online.map { OnlineBanner(store: store, online: $0, compact: true).text }
        return HStack(spacing: 8) {
            Circle().fill(store.color(h.active)).frame(width: 14, height: 14)
            VStack(alignment: .leading, spacing: 0) {
                Text("\(h.name) · \(h.credits)\(Coin.glyph) · \(h.phaseLabel)").font(Theme.ui(15, .semibold).monospacedDigit())
                Text((["R\(h.round)", "★\(h.axis)/\(h.allies)"] + (online.map { [$0] } ?? [])).joined(separator: " · "))
                    .font(Theme.ui(11)).foregroundStyle(Theme.dim)
            }
            .lineLimit(1).minimumScaleFactor(0.8)
            if game.online?.sending == true { ProgressView().controlSize(.mini) }
            if game.chat.unread > 0 { Circle().fill(Theme.brass).frame(width: 8, height: 8).accessibilityLabel("\(game.chat.unread) new chat messages") }
            Image(systemName: "chevron.down").font(Theme.ui(11))
        }
        .padding(.horizontal, 12).frame(height: 44)
        .background(Theme.paper.opacity(0.95), in: .capsule)
    }

    // MARK: - Over the map, above the strip

    @ViewBuilder private var mapExtras: some View {
        if let tray {
            trayChip(tray)
        } else {
            VStack(alignment: .leading, spacing: 6) {
                if let hint { chip { Text(hint).font(Theme.ui(12)).foregroundStyle(Theme.brass).lineLimit(2) } }
                if let loc = game.panel.location, !prompting { placeChip(loc) }
            }
        }
    }

    /// Moving: the place the units are picked from and what to do next; its units are chips in the strip.
    private func trayChip(_ loc: PanelVM.Location) -> some View {
        let here = game.ordersAt(loc.id).count
        return chip {
            HStack(spacing: 8) {
                Button { details = true } label: {
                    HStack(spacing: 6) {
                        Circle().fill(store.color(game.map.owners[loc.id] ?? "N")).frame(width: 9, height: 9)
                        Text(loc.name).font(Theme.ui(12, .semibold))
                        Text(loc.picked > 0 ? "\(loc.picked) picked · tap a destination" : loc.canSelect ? "pick units below" : "")
                            .font(Theme.ui(11)).foregroundStyle(Theme.brass)
                        // #292: the picked units' totals, shortened to fit the chip
                        if loc.picked > 0, let p = loc.pickedPower {
                            Text("· A\(p.attack) D\(p.defense) \(p.cost)\(Coin.glyph)").font(Theme.ui(11).monospacedDigit()).foregroundStyle(Theme.dim)
                                .accessibilityLabel("attack \(p.attack), defense \(p.defense), cost \(p.cost)")
                        }
                        if here > 0 { Text(here == 1 ? "· 1 order here" : "· \(here) orders here").font(Theme.ui(11)).foregroundStyle(Theme.dim) }
                        Image(systemName: "chevron.right").font(Theme.ui(11))
                    }
                    .lineLimit(1).frame(minHeight: 32).contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("\(loc.name) orders and details")
                Button("Close", systemImage: "xmark") { store.tap(nil) }.labelStyle(.iconOnly).font(Theme.ui(12)).foregroundStyle(Theme.dim)
                    .frame(minWidth: 32, minHeight: 32)
            }
        }
    }

    /// The deploy step the player is on, or building a facility, so the next tap is never a guess.
    private var hint: String? {
        guard h.human else { return nil }
        if building { return "Tap a highlighted territory to place the facility there" }
        if h.phase == "deploy", let d = game.panel.deploy, d.selected != nil {
            // The bridge puts the first step (pick a facility) in deploy.hint and the ship's second step (pick a sea zone) in help.
            return game.panel.help.isEmpty ? d.hint : game.panel.help
        }
        return nil
    }

    /// The selected place in one line; the chevron opens its full details.
    private func placeChip(_ loc: PanelVM.Location) -> some View {
        chip {
            HStack(spacing: 8) {
                Button { details = true } label: {
                    HStack(spacing: 6) {
                        Circle().fill(store.color(game.map.owners[loc.id] ?? "N")).frame(width: 9, height: 9)
                        Text(loc.name).font(Theme.ui(12, .semibold))
                        if let power = loc.power.first { Text(power).font(Theme.ui(11)).foregroundStyle(Theme.brass) }
                        else { Text(loc.subtitle).font(Theme.ui(11)).foregroundStyle(Theme.dim) }
                        Image(systemName: "chevron.right").font(Theme.ui(11))
                    }
                    .lineLimit(1).frame(minHeight: 32).contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("\(loc.name) details")
                Button("Close", systemImage: "xmark") { store.tap(nil) }.labelStyle(.iconOnly).font(Theme.ui(12)).foregroundStyle(Theme.dim)
                    .frame(minWidth: 32, minHeight: 32)
            }
        }
    }

    private func chip<Content: View>(@ViewBuilder _ content: () -> Content) -> some View {
        content()
            .padding(.horizontal, 10).padding(.vertical, 4)
            .background(Theme.paper.opacity(0.95), in: .capsule)
            .overlay(Capsule().strokeBorder(Theme.line.opacity(0.6)))
            .frame(maxWidth: 460, alignment: .leading)
    }

    // MARK: - Orders and details

    private var detailsSheet: some View {
        NavigationStack {
            ScrollView {
                PanelView(store: store, game: game, showsReports: false, onReport: { details = false; sheet = .report }, stackedRows: true).padding(12)
            }
            .background(Theme.ink)
            .navigationTitle(game.panel.location?.name ?? "Orders")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { details = false } } }
        }
        .presentationBackground(Theme.ink)
        .preferredColorScheme(.dark)
    }
}

private struct PromptHeightKey: PreferenceKey {
    static let defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}
