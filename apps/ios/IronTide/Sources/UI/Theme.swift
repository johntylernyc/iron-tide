// Deco Inlay Streamline (the 0.4.7 UI overhaul): light paper chrome, brass hairlines, Cinzel
// letterspaced display caps, Jost controls, muted national tints on filled controls — full power
// colour only on dots. Values come from packages/design/tokens.json via the generated Tokens.swift.
import SwiftUI

enum Theme {
    // Surfaces, lightest to most tinted. The old names stay so every screen flips together:
    // ink was the app background, ink2 a panel, ink3 a raised control.
    static let paper = Color(hex: DecoTokens.paper)
    static let wash = Color(hex: DecoTokens.wash)
    static let home = Color(hex: DecoTokens.home)
    static let ink = home
    static let ink2 = paper
    static let ink3 = wash
    static let line = Color(hex: DecoTokens.line)
    static let lineSoft = Color(hex: DecoTokens.lineSoft)
    static let text = Color(hex: DecoTokens.ink)
    static let dim = Color(hex: DecoTokens.dim)
    static let faint = Color(hex: DecoTokens.faint)
    static let brass = Color(hex: DecoTokens.brass)
    static let brass2 = Color(hex: DecoTokens.brass2)
    static let brassInk = Color(hex: DecoTokens.brassInk)
    static let good = Color(hex: DecoTokens.good)
    static let bad = Color(hex: DecoTokens.bad)
    /// Mild warning (a turn's final minute).
    static let warn = Color(hex: DecoTokens.warn)
    /// The stand-off segment of an odds bar.
    static let draw = Color(hex: DecoTokens.draw)
    static let row = Color(hex: DecoTokens.row)
    static let stepno = Color(hex: DecoTokens.stepno)
    static let assaultWash = Color(hex: DecoTokens.assaultWash)
    static let warnWash = Color(hex: DecoTokens.warnWash)
    /// The attack plan has always been on paper; on Deco everything is.
    static let paperInk = text
    /// Dice: a hit is green and a miss red, the same on web and iOS.
    static let hit = Color(hex: DecoTokens.good)
    static let miss = Color(hex: DecoTokens.bad)
    /// Shadow under floating cards (rgba(60,48,20,…) in the design proof).
    static let shade = Color(hex: "#3c3014")

    // MARK: Type roles (the anatomy's contract)

    /// Body, rows and data: Barlow Condensed.
    static func ui(_ size: CGFloat, _ weight: Font.Weight = .regular) -> Font {
        switch weight {
        case .semibold, .bold, .heavy, .black: Font.custom("BarlowCondensed-SemiBold", size: size)
        case .medium: Font.custom("BarlowCondensed-Medium", size: size)
        default: Font.custom("BarlowCondensed-Regular", size: size)
        }
    }
    /// Every control: Jost, 500 caps (pair with `.decoCaps()`).
    static func control(_ size: CGFloat, _ weight: Font.Weight = .medium) -> Font {
        switch weight {
        case .semibold, .bold, .heavy, .black: Font.custom("Jost-SemiBold", size: size)
        default: Font.custom("Jost-Medium", size: size)
        }
    }
    /// Display, headings and phase names: Cinzel, letterspaced caps (pair with `.decoCaps(wide:)`).
    static func display(_ size: CGFloat, _ weight: Font.Weight = .semibold) -> Font {
        switch weight {
        case .bold, .heavy, .black: Font.custom("Cinzel-Bold", size: size)
        default: Font.custom("Cinzel-SemiBold", size: size)
        }
    }
    /// Hints, annotations and rule notes: Cormorant Garamond italic.
    static func annotation(_ size: CGFloat) -> Font { Font.custom("CormorantGaramond-MediumItalic", size: size) }

    /// A control filled with the active power's muted tint (N before a power is active).
    static func tintTop(_ power: String?) -> Color { Color(hex: DecoTokens.powerTop[power ?? "N"] ?? DecoTokens.powerTop["N"]!) }
    static func tintEdge(_ power: String?) -> Color { Color(hex: DecoTokens.powerEdge[power ?? "N"] ?? DecoTokens.powerEdge["N"]!) }
    static func tintInk(_ power: String?) -> Color { Color(hex: DecoTokens.powerInk[power ?? "N"] ?? DecoTokens.powerInk["N"]!) }
}

extension View {
    /// Letterspaced uppercase, the Deco signature for Cinzel headings and Jost controls.
    func decoCaps(_ tracking: CGFloat = 1.4) -> some View {
        self.textCase(.uppercase).tracking(tracking)
    }
}

private struct ActivePowerKey: EnvironmentKey { static let defaultValue: String? = nil }
extension EnvironmentValues {
    /// The power whose turn it is; prominent buttons take its muted tint.
    var activePower: String? {
        get { self[ActivePowerKey.self] }
        set { self[ActivePowerKey.self] = newValue }
    }
}

/// The Deco pill: hairline-bordered capsule, Jost caps. Prominent = the active power's muted
/// gradient with a double-outline ring (paper gap, then the tint's edge). `BrassButton` keeps its
/// name from the ink-and-brass system so every call site restyles without churn.
struct BrassButton: ButtonStyle {
    var prominent = false
    var on = false
    /// No side padding and fills its column: for icon buttons that share a narrow row.
    var tight = false
    @Environment(\.isEnabled) private var enabled
    @Environment(\.activePower) private var power

    func makeBody(configuration: Configuration) -> some View {
        let edge = Theme.tintEdge(power)
        configuration.label
            .font(prominent ? Theme.control(12, .semibold) : Theme.control(11.5))
            .decoCaps(1.3)
            // uppercase is visual only: VoiceOver (and the UI tests) keep the written casing
            .accessibilityRepresentation { configuration.label }
            .lineLimit(1).minimumScaleFactor(0.8) // short labels such as "Close" must never wrap letter by letter
            .foregroundStyle(prominent ? Theme.tintInk(power) : Theme.brass2)
            .padding(.horizontal, tight ? 0 : 14)
            .frame(maxWidth: tight ? .infinity : nil, minHeight: tight ? 44 : 36)
            .background {
                if prominent {
                    Capsule().fill(LinearGradient(colors: [Theme.tintTop(power), edge], startPoint: .top, endPoint: .bottom))
                } else {
                    Capsule().fill(on ? Theme.wash : Theme.paper)
                }
            }
            .overlay(Capsule().strokeBorder(prominent ? edge : Theme.brass.opacity(on ? 1 : 0.8), lineWidth: 1))
            .overlay { if prominent { // the double outline: a paper gap, then the tint's edge again
                Capsule().inset(by: -2).stroke(Theme.paper, lineWidth: 3)
                Capsule().inset(by: -3.5).stroke(edge.opacity(0.7), lineWidth: 1)
            } }
            .shadow(color: prominent ? Theme.shade.opacity(0.25) : .clear, radius: 7, y: 4)
            .opacity(enabled ? 1 : 0.38)
            .scaleEffect(configuration.isPressed ? 0.96 : 1)
    }
}

extension ButtonStyle where Self == BrassButton {
    static var brass: BrassButton { BrassButton() }
    static var brassProminent: BrassButton { BrassButton(prominent: true) }
    static func brass(on: Bool) -> BrassButton { BrassButton(on: on) }
}

/// Paper card with a brass hairline, an inner brass frame and a soft float shadow.
struct Card<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        VStack(alignment: .leading, spacing: 10) { content }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(14)
            .background(Theme.paper, in: .rect(cornerRadius: DecoTokens.radiusCard))
            .overlay(RoundedRectangle(cornerRadius: DecoTokens.radiusCard).strokeBorder(Theme.line))
            .overlay(RoundedRectangle(cornerRadius: DecoTokens.radiusCard - 2).inset(by: 2).strokeBorder(Theme.brass.opacity(0.2)))
            .shadow(color: Theme.shade.opacity(0.18), radius: 9, y: 5)
    }
}

/// A card or section heading: brass diamond, Cinzel letterspaced caps.
struct DecoHeading: View {
    let text: String
    var size: CGFloat = 11.5
    var color: Color = Theme.brass2
    var body: some View {
        HStack(spacing: 7) {
            Diamond().fill(Theme.brass).frame(width: 7, height: 7)
            Text(text).font(Theme.display(size)).decoCaps(size * 0.12).foregroundStyle(color)
        }
    }
}

/// The rotated square that marks phases, badges and legends across the system.
struct Diamond: Shape {
    func path(in rect: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: rect.midX, y: rect.minY))
        p.addLine(to: CGPoint(x: rect.maxX, y: rect.midY))
        p.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
        p.addLine(to: CGPoint(x: rect.minX, y: rect.midY))
        p.closeSubpath()
        return p
    }
}

/// A count in a brass diamond (orders badges and the like).
struct DiamondBadge: View {
    let count: Int
    var body: some View {
        Text("\(count)").font(Theme.ui(11, .bold)).foregroundStyle(Theme.brassInk)
            .frame(minWidth: 20, minHeight: 20)
            .background(Diamond().fill(Theme.brass))
            .accessibilityLabel("\(count) orders")
    }
}

struct PieceIcon: View {
    let owner, type: String
    var size: CGFloat = 26
    var body: some View {
        Group {
            if let url = Bundle.main.url(forResource: "piece_\(owner)_\(type == "mobile_aa_gun" ? "aa_gun" : type)", withExtension: "png"), let image = UIImage(contentsOfFile: url.path) {
                Image(uiImage: image).resizable().scaledToFit()
            } else {
                Image(systemName: "questionmark")
            }
        }
        .frame(width: size * 1.35, height: size)
        .accessibilityHidden(true)
    }
}

/// Slim segmented odds: win, stand-off, lose, with gaps between the segments (the Deco triple).
struct OddsBar: View {
    let win, draw, lose: Double
    init(odds: Odds) { win = odds.win; draw = odds.draw; lose = odds.lose }
    init(odds: OrderOdds) { win = odds.win; draw = odds.draw; lose = odds.lose }
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            GeometryReader { g in
                HStack(spacing: 2) {
                    seg(Theme.good, width: g.size.width * win)
                    seg(Theme.draw, width: g.size.width * draw)
                    seg(Theme.bad, width: g.size.width * lose)
                }
            }
            .frame(height: 10)
            Text("Attacker wins \(Int((win * 100).rounded()))% · stand-off \(Int((draw * 100).rounded()))% · defender holds \(Int((lose * 100).rounded()))%")
                .font(Theme.ui(12)).foregroundStyle(Theme.dim)
        }
    }
    private func seg(_ color: Color, width: CGFloat) -> some View {
        RoundedRectangle(cornerRadius: 2).fill(color).frame(width: max(0, width - 2))
    }
}

/// Wraps its children onto new lines, like flex-wrap on the web.
struct FlowRow: Layout {
    var spacing: CGFloat = 6
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(width: proposal.width ?? .infinity, subviews).size
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let r = arrange(width: bounds.width, subviews)
        for (i, f) in r.frames.enumerated() { subviews[i].place(at: CGPoint(x: bounds.minX + f.minX, y: bounds.minY + f.minY), proposal: .unspecified) }
    }
    private func arrange(width: CGFloat, _ subviews: Subviews) -> (size: CGSize, frames: [CGRect]) {
        var x: CGFloat = 0, y: CGFloat = 0, rowH: CGFloat = 0, maxX: CGFloat = 0
        var frames: [CGRect] = []
        for v in subviews {
            let s = v.sizeThatFits(.unspecified)
            if x > 0, x + s.width > width { x = 0; y += rowH + spacing; rowH = 0 }
            frames.append(CGRect(origin: CGPoint(x: x, y: y), size: s))
            x += s.width + spacing; rowH = max(rowH, s.height); maxX = max(maxX, x - spacing)
        }
        return (CGSize(width: maxX, height: y + rowH), frames)
    }
}
