// The profile's play-style panel (#261): a scope switch (Overall, Axis, Allies, one power) and, on your own profile,
// Online / All games, then the record, the scouting report, the percentile bars and the charts. Web:
// apps/web/src/profile/PlayStyle.tsx; Android: PlayStyle.kt. Same panels, order and words; the figures and sentences
// come from packages/warbook analytics.ts, so nothing here works one out.
// Layout: narrow (iPhone, the folded Duo's cover screen) the charts stack as cards in the scrolling profile; wide
// (iPad, the open Duo, a wide sheet) they sit in a two-column grid. It goes by the width the panel is given, so a
// sidebar, Split View or Stage Manager window that narrows it gets the stacked layout.
import SwiftUI

struct PlayStyleView: View {
    let store: GameStore
    let data: ProfileAnalytics
    var own = true
    @State private var source: String
    @State private var scope = "all"
    @State private var width: CGFloat = 0
    /// At least this wide: the charts in two columns.
    static let twoColumns: CGFloat = 520

    /// `width`: the width to lay out for before the panel has measured itself (tests render it off screen).
    init(store: GameStore, data: ProfileAnalytics, own: Bool = true, width: CGFloat = 0) {
        self.store = store; self.data = data; self.own = own
        _source = State(initialValue: own ? "all" : "online")
        _width = State(initialValue: width)
    }

    var body: some View {
        let views = data.views(source)
        if let v = views[scope] ?? views["all"] {
            content(v, views: views)
        } else {
            Text(PlayStyle.noWarsNote).font(.caption).foregroundStyle(Theme.dim)
        }
    }

    @ViewBuilder private func content(_ v: ProfileAnalytics.ScopeView, views: [String: ProfileAnalytics.ScopeView]) -> some View {
        let a = v.analytics, shown = views[scope] != nil ? scope : "all"
        VStack(alignment: .leading, spacing: 10) {
            FlowRow(spacing: 4) {
                ForEach(PlayStyle.scopes(store.rules).filter { views[$0] != nil }, id: \.self) { s in
                    chip(PlayStyle.scopeName(s, store.rules), on: s == shown) { scope = s }
                }
            }
            .accessibilityElement(children: .contain).accessibilityLabel("Show")
            if own {
                FlowRow(spacing: 4) {
                    ForEach(PlayStyle.sources, id: \.key) { s in
                        chip(s.label, on: s.key == source) { source = s.key }
                            .disabled(data.views(s.key).isEmpty).opacity(data.views(s.key).isEmpty ? 0.38 : 1)
                    }
                }
                .accessibilityElement(children: .contain).accessibilityLabel("Games")
            }
            record(a)
            if !v.report.isEmpty {
                VStack(alignment: .leading, spacing: 3) {
                    ForEach(v.report, id: \.self) { r in
                        HStack(alignment: .firstTextBaseline, spacing: 6) {
                            Text("•").foregroundStyle(Theme.dim)
                            Text(r).font(.system(.subheadline, design: .serif).italic()).fixedSize(horizontal: false, vertical: true)
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
            }
            if v.percentiles.isEmpty { Text(PlayStyle.qualifyNote()).font(.caption).foregroundStyle(Theme.dim) }
            PercentileBars(a: a, pct: v.percentiles)
            charts(a)
            if !v.story.isEmpty { Text(v.story).font(.caption).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width = $0 }
    }

    private func record(_ a: ProfileAnalytics.Analytics) -> some View {
        var t = Text("\(a.wars) war\(a.wars == 1 ? "" : "s") · \(a.wins)–\(a.losses)\(a.draws > 0 ? "–\(a.draws)" : "")").font(.subheadline)
        if let lo = a.winLow, let hi = a.winHigh, a.wars >= 3 {
            t = t + Text(" · true win rate most likely \(PlayStyle.percent(lo))–\(PlayStyle.percent(hi))%").font(.caption).foregroundColor(Theme.dim)
        }
        return t.fixedSize(horizontal: false, vertical: true)
    }

    /// Which charts have something to draw (each one is left out otherwise, as on the web).
    private func charts(_ a: ProfileAnalytics.Analytics) -> some View {
        let income = max(a.incomeCurve.count, a.baselineCurve?.count ?? 0) >= 2
        let spend = [a.spendMix.land, a.spendMix.air, a.spendMix.sea, a.spendMix.research, a.spendMix.facilities].contains { $0 > 0 }
        let map = a.fights.contains { MapData.shared.anchor($0.loc) != nil }
        let cols = width >= Self.twoColumns ? [GridItem(.flexible(), spacing: 12, alignment: .top), GridItem(.flexible(), spacing: 12, alignment: .top)]
                                            : [GridItem(.flexible(), alignment: .top)]
        return VStack(alignment: .leading, spacing: 12) {
            LazyVGrid(columns: cols, alignment: .leading, spacing: 12) {
                if income { panel { IncomeCurve(a: a, own: own) } }
                if spend { panel { SpendMix(mix: a.spendMix) } }
                panel { PowerWheel(store: store, a: a, picked: scope) { p in scope = scope == p ? "all" : p } }
            }
            if map { panel { BattleMap(store: store, a: a, own: own) } }
        }
    }

    private func panel<C: View>(@ViewBuilder _ c: () -> C) -> some View {
        c().frame(maxWidth: .infinity, alignment: .leading).padding(10)
            .background(Theme.ink2, in: .rect(cornerRadius: Tokens.radiusSmall))
    }

    private func chip(_ label: String, on: Bool, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) {
            Text(label).font(.system(size: Tokens.textMicro, weight: .medium))
                .padding(.horizontal, 10).frame(minHeight: 32)
                .foregroundStyle(on ? Theme.paperInk : Theme.text)
                .background(on ? Theme.brass : Theme.ink2, in: .capsule)
                .overlay(Capsule().strokeBorder(on ? Theme.brass : Theme.line))
                .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}
