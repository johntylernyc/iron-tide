// The profile's play-style charts (#261), drawn with Swift Charts and Canvas. Every figure comes from packages/warbook
// analytics.ts (through the server or the bridge); these only draw them. Web: apps/web/src/profile/charts.tsx; Android:
// ProfileCharts.kt. Same panels, same order, same words. Colours come only from Theme / Tokens.
import Charts
import SwiftUI

/// The play style's words and colour scale, word for word with the web (charts.tsx, PlayStyle.tsx, warbook analytics.ts).
enum PlayStyle {
    /// METRICS in analytics.ts: key and label, in the order the percentile panel shows them.
    static let metrics: [(key: String, label: String)] = [
        ("winRate", "Win rate"), ("incomeIndex", "Income+"), ("exchange", "Exchange ratio"), ("aggression", "Attacks per turn"),
        ("attackWin", "Attack win %"), ("defenseWin", "Defence win %"), ("luck", "Dice luck"), ("capitals", "Capitals per war"),
    ]
    /// NO_WARS_NOTE and qualifyNote() in analytics.ts (QUALIFY_WARS = 5).
    static let noWarsNote = "Finish a war and your play style appears here."
    static func qualifyNote(_ n: Int = 5) -> String { "Percentiles appear after \(n) online wars in this view." }
    /// PLAYER_GONE in PlayerSheet.tsx.
    static let playerGone = "This profile isn't available."
    /// SOURCE_LABEL in PlayStyle.tsx.
    static let sources: [(key: String, label: String)] = [("online", "Online"), ("all", "All games")]

    /// SCOPES in analytics.ts: Overall, the two sides, then each power in the rules' order.
    static func scopes(_ rules: Rules) -> [String] { ["all", "Axis", "Allies"] + rules.powers.map(\.id) }
    static func scopeName(_ s: String, _ rules: Rules) -> String {
        s == "all" ? "Overall" : s == "Axis" || s == "Allies" ? s : rules.powers.first { $0.id == s }?.name ?? s
    }

    /// A number as JavaScript's String() writes it: 104, 2.4, -1.5 (never "104.0").
    static func jsNumber(_ v: Double) -> String {
        v == v.rounded() && abs(v) < 1e15 ? String(Int(v)) : String(v)
    }
    /// JavaScript's Math.round: halves go up (-2.5 → -2).
    static func jsRound(_ v: Double) -> Int { Int((v + 0.5).rounded(.down)) }
    /// metricText in charts.tsx: how a metric's value reads under its bar.
    static func metricText(_ key: String, _ v: Double?) -> String {
        guard let v else { return "–" }
        switch key {
        case "winRate", "attackWin", "defenseWin": return "\(jsRound(v * 100))%"
        case "incomeIndex": return jsNumber(v)
        case "luck": return "\(v > 0 ? "+" : "")\(jsNumber(v))"
        case "exchange": return String(format: "%.2f", v)
        default: return String(format: "%.1f", v)
        }
    }
    /// A share as a whole percent, as the web writes it (Math.round(x * 100)).
    static func percent(_ v: Double) -> Int { jsRound(v * 100) }

    private static func rgb(_ hex: String) -> [Double] {
        let v = UInt32(hex.dropFirst(), radix: 16) ?? 0
        return [Double((v >> 16) & 255), Double((v >> 8) & 255), Double(v & 255)]
    }
    /// pctColor in charts.tsx: blue (low) through grey to red (high), tokens pctLow, pctMid, pctHigh. 0–255 channels.
    static func pctRGB(_ p: Double) -> [Int] {
        let t = max(0, min(100, p)) / 100
        let lo = rgb(Tokens.pctLow), mid = rgb(Tokens.pctMid), hi = rgb(Tokens.pctHigh)
        let (a, b, u) = t < 0.5 ? (lo, mid, t * 2) : (mid, hi, (t - 0.5) * 2)
        return a.indices.map { jsRound(a[$0] + (b[$0] - a[$0]) * u) }
    }
    static func pctColor(_ p: Double) -> Color {
        let c = pctRGB(p)
        return Color(red: Double(c[0]) / 255, green: Double(c[1]) / 255, blue: Double(c[2]) / 255)
    }
}

/// A chart's small caps caption (web: `.pchart figcaption`).
struct ChartCaption: View {
    let text: String
    var body: some View {
        Text(text.uppercased()).font(.system(size: 10, weight: .semibold)).kerning(0.8).foregroundStyle(Theme.dim)
            .accessibilityAddTraits(.isHeader)
    }
}

/// A legend swatch and its words.
private struct Swatch: View {
    let color: Color
    let text: String
    var body: some View {
        HStack(spacing: 4) {
            RoundedRectangle(cornerRadius: 2).fill(color).frame(width: 10, height: 10)
            Text(text).font(.caption2).foregroundStyle(Theme.dim)
        }
    }
}

// MARK: - 1. Percentile bars

/// Every headline metric against every qualified player; before percentiles, the values alone as tiles.
struct PercentileBars: View {
    let a: ProfileAnalytics.Analytics
    let pct: [String: Int?]

    var body: some View {
        if !pct.values.contains(where: { $0 != nil }) {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 104), spacing: 6)], spacing: 6) {
                ForEach(PlayStyle.metrics, id: \.key) { m in
                    VStack(spacing: 2) {
                        Text(PlayStyle.metricText(m.key, a.metric(m.key))).font(.system(size: 18, weight: .bold)).monospacedDigit()
                        Text(m.label.uppercased()).font(.system(size: 9, weight: .semibold)).kerning(0.6).foregroundStyle(Theme.dim)
                            .multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.8)
                    }
                    .frame(maxWidth: .infinity).padding(.vertical, 8).padding(.horizontal, 4)
                    .background(Theme.ink2, in: .rect(cornerRadius: 8))
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("\(m.label): \(PlayStyle.metricText(m.key, a.metric(m.key)))")
                }
            }
            .accessibilityElement(children: .contain).accessibilityLabel("Play style")
        } else {
            Grid(alignment: .leading, horizontalSpacing: 8, verticalSpacing: 8) {
                ForEach(PlayStyle.metrics, id: \.key) { m in
                    let p = pct[m.key] ?? nil, v = a.metric(m.key)
                    GridRow {
                        Text(m.label).font(.caption).foregroundStyle(Theme.dim).lineLimit(1).minimumScaleFactor(0.8)
                        PercentileTrack(p: p).frame(height: 22)
                        Text(PlayStyle.metricText(m.key, v)).font(.caption).monospacedDigit().frame(minWidth: 48, alignment: .trailing)
                    }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("\(m.label): \(PlayStyle.metricText(m.key, v))\(p.map { ", \($0)th percentile" } ?? "")")
                }
            }
            .accessibilityElement(children: .contain).accessibilityLabel("Percentile rankings")
        }
    }
}

private struct PercentileTrack: View {
    let p: Int?
    var body: some View {
        GeometryReader { g in
            let w = g.size.width
            ZStack(alignment: .leading) {
                Capsule().fill(Theme.ink2).frame(height: 8)
                if let p {
                    let x = w * CGFloat(p) / 100, c = PlayStyle.pctColor(Double(p))
                    Capsule().fill(c.opacity(0.55)).frame(width: max(8, x), height: 8)
                    Text("\(p)").font(.system(size: 10, weight: .bold)).foregroundStyle(Theme.text)
                        .frame(width: 22, height: 22).background(c, in: .circle).overlay(Circle().strokeBorder(Theme.ink, lineWidth: 2))
                        .position(x: min(max(11, x), w - 11), y: g.size.height / 2)
                }
            }
            .frame(maxHeight: .infinity)
        }
        .accessibilityHidden(true)
    }
}

// MARK: - 2. Income by round

struct IncomeCurve: View {
    let a: ProfileAnalytics.Analytics
    var own = true
    private struct Pt: Identifiable { let series: String; let round: Int; let v: Double; var id: String { "\(series)\(round)" } }

    var body: some View {
        let mine = a.incomeCurve, base = a.baselineCurve ?? []
        if max(mine.count, base.count) >= 2 {
            let you = own ? "You" : "This player"
            let pts = (base.count > 1 ? base.enumerated().map { Pt(series: "Average player", round: $0.offset + 1, v: $0.element) } : [])
                + mine.enumerated().map { Pt(series: you, round: $0.offset + 1, v: $0.element) }
            VStack(alignment: .leading, spacing: 4) {
                ChartCaption(text: "Income by round")
                Chart(pts) { pt in
                    LineMark(x: .value("Round", pt.round), y: .value("Income", pt.v), series: .value("Who", pt.series))
                        .foregroundStyle(pt.series == you ? Theme.brass : Theme.dim)
                        .lineStyle(pt.series == you ? StrokeStyle(lineWidth: 2.5) : StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
                }
                .chartLegend(.hidden)
                .chartXScale(domain: 1...max(mine.count, base.count))
                .chartXAxis { AxisMarks(values: .automatic(desiredCount: 6)) { AxisValueLabel().foregroundStyle(Theme.faint) } }
                .chartYAxis { AxisMarks(position: .leading, values: .automatic(desiredCount: 3)) { AxisGridLine().foregroundStyle(Theme.line); AxisValueLabel().foregroundStyle(Theme.faint) } }
                .frame(height: 120)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("Income by round: \(mine.map(PlayStyle.jsNumber).joined(separator: ", "))\(base.isEmpty ? "" : "; average player \(base.map(PlayStyle.jsNumber).joined(separator: ", "))")")
                HStack(spacing: 10) {
                    Swatch(color: Theme.brass, text: you)
                    if base.count > 1 { Swatch(color: Theme.dim, text: "Average player") }
                }
            }
        }
    }
}

// MARK: - 4. Spending

struct SpendMix: View {
    let mix: ProfileAnalytics.Spend
    static let parts: [(key: String, label: String, color: Color)] = [
        ("land", "Land", Theme.brass), ("air", "Air", Color(hex: Tokens.teams["Allies"] ?? Tokens.brass)), ("sea", "Sea", Theme.good),
        ("research", "Research", Theme.warn), ("facilities", "Facilities", Theme.dim),
    ]
    private func share(_ k: String) -> Double {
        switch k { case "land": mix.land; case "air": mix.air; case "sea": mix.sea; case "research": mix.research; default: mix.facilities }
    }

    var body: some View {
        let parts = Self.parts.filter { share($0.key) > 0 }
        if !parts.isEmpty {
            VStack(alignment: .leading, spacing: 4) {
                ChartCaption(text: "Spending")
                Chart(parts, id: \.key) { p in
                    BarMark(x: .value("Share", share(p.key)), y: .value("Spending", "all"), height: .fixed(14))
                        .foregroundStyle(p.color)
                }
                .chartXAxis(.hidden).chartYAxis(.hidden).chartLegend(.hidden)
                .chartXScale(domain: 0...max(1, parts.reduce(0) { $0 + share($1.key) }))
                .frame(height: 16).clipShape(.rect(cornerRadius: 4))
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(parts.map { "\($0.label) \(PlayStyle.percent(share($0.key)))%" }.joined(separator: ", "))
                FlowRow(spacing: 10) {
                    ForEach(parts, id: \.key) { p in Swatch(color: p.color, text: "\(p.label) \(PlayStyle.percent(share(p.key)))%") }
                }
                .accessibilityHidden(true)
            }
        }
    }
}

// MARK: - 5. By power

/// The five powers: wars played and won; tap one to look at that power alone.
struct PowerWheel: View {
    let store: GameStore
    let a: ProfileAnalytics.Analytics
    let picked: String
    let pick: (String) -> Void

    var body: some View {
        let most = max(1, a.powers.map(\.wars).max() ?? 1)
        VStack(alignment: .leading, spacing: 4) {
            ChartCaption(text: "By power")
            HStack(spacing: 4) {
                ForEach(a.powers, id: \.power) { p in
                    let name = store.powerName(p.power), rate = p.winRate.map { "\(PlayStyle.percent($0))%" }
                    Button { pick(p.power) } label: {
                        VStack(spacing: 2) {
                            ZStack(alignment: .bottom) {
                                RoundedRectangle(cornerRadius: 3).fill(Theme.ink2)
                                RoundedRectangle(cornerRadius: 3).fill(store.color(p.power).opacity(0.35)).frame(height: 48 * CGFloat(p.wars) / CGFloat(most))
                                RoundedRectangle(cornerRadius: 3).fill(store.color(p.power)).frame(height: 48 * CGFloat(p.wins) / CGFloat(most))
                            }
                            .frame(width: 14, height: 48).clipShape(.rect(cornerRadius: 3))
                            Text(rate ?? "–").font(.caption.bold()).monospacedDigit()
                            Text(name).font(.system(size: 10)).foregroundStyle(Theme.dim).lineLimit(1).minimumScaleFactor(0.7)
                        }
                        .frame(maxWidth: .infinity, minHeight: 96).padding(.vertical, 4)
                        .background(Theme.ink3, in: .rect(cornerRadius: 8))
                        .overlay(RoundedRectangle(cornerRadius: 8).strokeBorder(picked == p.power ? Theme.brass : Theme.line))
                    }
                    .buttonStyle(.plain)
                    .disabled(p.wars == 0).opacity(p.wars == 0 ? 0.5 : 1)
                    .accessibilityLabel("\(name): \(p.wars) wars, \(rate.map { "\($0) won" } ?? "none")")
                    .accessibilityAddTraits(picked == p.power ? .isSelected : [])
                }
            }
        }
    }
}

// MARK: - 3. Where the player fights

/// One dot per place, sized by battles, green won / red lost, filled attacks, ringed defences. Drawn on the iOS map's own
/// atlas (Resources/Generated/map.json: the web map's projection, land outlines and label positions).
struct BattleMap: View {
    let store: GameStore
    let a: ProfileAnalytics.Analytics
    var own = true
    private static let map = MapData.shared

    var body: some View {
        let spots = a.fights.compactMap { f in Self.map.anchor(f.loc).map { (f, $0) } }.prefix(60)
        if !spots.isEmpty {
            let most = Double(spots.map { $0.0.attacks + $0.0.defenses }.max() ?? 1)
            VStack(alignment: .leading, spacing: 4) {
                ChartCaption(text: own ? "Where you fight" : "Where they fight")
                Canvas { ctx, size in
                    let k = size.width / CGFloat(Self.map.w)
                    var land = Path()
                    for r in Self.map.regions { for ring in r.rings { land.addPath(Self.path(ring, k)) } }
                    ctx.fill(land, with: .color(Theme.ink3))
                    ctx.stroke(land, with: .color(Theme.lineSoft), lineWidth: max(0.5, k))
                    for (f, at) in spots {
                        let n = Double(f.attacks + f.defenses), rad = CGFloat(9 + 26 * n / most) * k
                        let c = f.won >= f.lost ? Theme.good : Theme.bad
                        let dot = Path(ellipseIn: CGRect(x: CGFloat(at.x) * k - rad, y: CGFloat(at.y) * k - rad, width: rad * 2, height: rad * 2))
                        if f.attacks >= f.defenses { ctx.fill(dot, with: .color(c.opacity(0.7))) }
                        ctx.stroke(dot, with: .color(c), lineWidth: max(1, 3 * k))
                    }
                }
                .aspectRatio(CGFloat(Self.map.w / Self.map.h), contentMode: .fit)
                .background(Theme.ink2, in: .rect(cornerRadius: Tokens.radiusSmall))
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("Battles by place: \(spots.prefix(8).map { "\(store.rules.regions[$0.0.loc]?.name ?? $0.0.loc) \($0.0.attacks + $0.0.defenses)" }.joined(separator: ", "))")
                FlowRow(spacing: 10) {
                    Swatch(color: Theme.good, text: "Won more")
                    Swatch(color: Theme.bad, text: "Lost more")
                    Text("Filled: attacked · ring: defended").font(.caption2).foregroundStyle(Theme.dim)
                }
                .accessibilityHidden(true)
            }
        }
    }

    private static func path(_ ring: [Float], _ k: CGFloat) -> Path {
        var p = Path()
        guard ring.count >= 6 else { return p }
        p.move(to: CGPoint(x: CGFloat(ring[0]) * k, y: CGFloat(ring[1]) * k))
        for i in stride(from: 2, to: ring.count - 1, by: 2) { p.addLine(to: CGPoint(x: CGFloat(ring[i]) * k, y: CGFloat(ring[i + 1]) * k)) }
        p.closeSubpath()
        return p
    }
}
