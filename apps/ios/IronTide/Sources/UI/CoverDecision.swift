// The folded Duo's full-screen phases: buying, research and the end of the war take the whole small screen
// instead of sharing it with the map, since none of them needs the map. The map is one tap away (CoverView).
import SwiftUI

struct CoverDecision: View {
    let store: GameStore
    let game: GameVM
    var onReport: () -> Void

    private var h: Header { game.header }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                if h.winner != nil {
                    PanelView(store: store, game: game, showsLocation: false, showsReports: false, onReport: onReport)
                } else if h.phase == "research" {
                    research
                } else if let shop = game.panel.shop {
                    purchase(shop)
                }
            }
            .padding(.horizontal, 4)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .scrollBounceBehavior(.basedOnSize)
        .foregroundStyle(Theme.text)
    }

    // MARK: - Research

    private var research: some View {
        VStack(alignment: .leading, spacing: 10) {
            DecoHeading(text: "Research", size: 13)
            if !game.panel.help.isEmpty { Text(game.panel.help).font(Theme.annotation(15)).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true) }
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 130), spacing: 8)], spacing: 8) {
                ForEach(game.panel.research ?? []) { r in
                    Button { store.send(["kind": "research", "attempts": r.n]) } label: {
                        Text(r.title).frame(maxWidth: .infinity, minHeight: 44)
                    }
                    // all plain pills: one gold primary per surface is the Deco rule
                    .buttonStyle(.brass).disabled(!r.enabled).advanceBusy(store.advancing)
                }
            }
        }
    }

    // MARK: - Purchase

    private func purchase(_ shop: PanelVM.Shop) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 124), spacing: 8)], spacing: 8) {
                ForEach(shop.rows) { row in cell(row) }
            }
            facilities(shop)
        }
    }

    private func cell(_ row: PanelVM.ShopRow) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 6) {
                PieceIcon(owner: h.active, type: row.unit, size: 26)
                VStack(alignment: .leading, spacing: 0) {
                    Text(row.label).font(Theme.ui(12, .semibold)).lineLimit(1).minimumScaleFactor(0.8)
                    Text("\(row.cost)\(Coin.glyph) · \(row.stats)").font(Theme.ui(11)).foregroundStyle(Theme.dim).lineLimit(1).minimumScaleFactor(0.7)
                }
            }
            HStack(spacing: 4) {
                Button { store.send(["kind": "unbuy", "unit": row.unit]) } label: { Image(systemName: "minus") }
                    .buttonStyle(BrassButton(tight: true)).frame(width: 38).disabled(row.count == 0).accessibilityLabel("Fewer \(row.label)")
                Text("\(row.count)").font(Theme.ui(15, .bold).monospacedDigit())
                    .foregroundStyle(row.count > 0 ? Theme.brass : Theme.dim).frame(maxWidth: .infinity)
                Button { store.send(["kind": "buy", "unit": row.unit]) } label: { Image(systemName: "plus") }
                    .buttonStyle(BrassButton(tight: true)).frame(width: 38).disabled(!row.canBuy).accessibilityLabel("More \(row.label)")
            }
        }
        .padding(8)
        .background(row.count > 0 ? Theme.brass.opacity(0.12) : Theme.ink2, in: .rect(cornerRadius: 10))
        .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(row.count > 0 ? Theme.brass.opacity(0.7) : Theme.line))
    }

    /// Damaged facilities to repair, and new ones to buy (placed in deploy).
    private func facilities(_ shop: PanelVM.Shop) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            ForEach(shop.facilities.filter { $0.damage > 0 }) { f in
                HStack {
                    Text(f.name).font(Theme.ui(12))
                    Text(f.capacity).font(Theme.ui(12).monospacedDigit()).foregroundStyle(Theme.bad)
                    Spacer()
                    Button("Repair \(f.repair)\(Coin.glyph)") { store.send(["kind": "repair", "at": f.id, "points": f.repair]) }
                        .buttonStyle(.brass).disabled(f.repair < 1)
                }
            }
            // bought now, placed in the deploy phase (#226)
            HStack(spacing: 6) {
                Label("New facility · \(shop.buildCost)\(Coin.glyph) · placed in deploy", systemImage: "building.2").font(Theme.ui(12))
                Spacer(minLength: 4)
                Button { store.send(["kind": "unbuyFacility"]) } label: { Image(systemName: "minus").frame(width: 16) }.buttonStyle(.brass).disabled(shop.facilityCount == 0).accessibilityLabel("Fewer facilities")
                Text("\(shop.facilityCount)").font(Theme.ui(12, .semibold).monospacedDigit()).frame(minWidth: 18)
                Button { store.send(["kind": "buyFacility"]) } label: { Image(systemName: "plus").frame(width: 16) }.buttonStyle(.brass).disabled(!shop.canBuyFacility).accessibilityLabel("More facilities")
            }
        }
    }
}
