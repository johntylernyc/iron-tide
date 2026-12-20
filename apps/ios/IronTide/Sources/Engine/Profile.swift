// The player's profile: finished wars kept on this device (Documents/ironTide.profile.json). When the player first signs in,
// the records (never the report documents) are copied to their account once, so the profile follows them to other devices.
// The bridge (packages/warbook, shared with the web) builds each war's record and its report document; this file only
// stores them and counts wins. Web counterpart: apps/web/src/profileStore.ts.
import Foundation
import Observation

/// One finished war, exactly as `bridge.ts` hands it over (`out.finished`).
struct FinishedWar: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let finishedAt: String
    let power: String
    let team: String
    let result: String      // "win" | "loss" | "draw"
    let rounds: Int
    let winner: String
    let reason: String
    /// The full report document (self-contained HTML). Dropped from all but the newest `keepReports` wars.
    var html: String?
    /// An online game the server removed the player from for not playing (a loss; the auto-leave rate).
    var autoLeft: Bool? = nil

    /// The bridge stamps JavaScript ISO times, which carry milliseconds.
    var date: Date {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f.date(from: finishedAt) ?? ISO8601DateFormatter().date(from: finishedAt) ?? .distantPast
    }
}

/// Removed for not playing, of the account's online games that ended for the player (GET /me/profile).
struct AutoLeave: Equatable { let left, games: Int }

struct Record3: Equatable {
    var wins = 0, losses = 0, draws = 0
    var played: Int { wins + losses + draws }
    var text: String { draws > 0 ? "\(wins)–\(losses)–\(draws)" : "\(wins)–\(losses)" }
    mutating func add(_ result: String) { if result == "win" { wins += 1 } else if result == "loss" { losses += 1 } else { draws += 1 } }
}

@MainActor @Observable
final class ProfileStore {
    static let keepReports = 5
    private(set) var wars: [FinishedWar] = []
    /// Signed in: the account's auto-leave rate (not stored on the device).
    var autoLeave: AutoLeave?
    @ObservationIgnored private static let url = URL.documentsDirectory.appending(path: "ironTide.profile.json")

    init() {
        if let data = try? Data(contentsOf: Self.url), let w = try? JSONDecoder().decode([FinishedWar].self, from: data) { wars = w }
    }

    /// Adds a war (newest first); the same id is never added twice.
    func add(_ war: FinishedWar) {
        guard !wars.contains(where: { $0.id == war.id }) else { return }
        wars.insert(war, at: 0)
        for i in wars.indices where i >= Self.keepReports { wars[i].html = nil }
        if let data = try? JSONEncoder().encode(wars) { try? data.write(to: Self.url, options: .atomic) }
    }

    /// Online games the server removed the player from (GET /me/profile): this device never saw them end, so they are
    /// added here as losses, once each (web: addAutoLeft in profileStore.ts).
    func addAutoLeft(_ server: [FinishedWar]) {
        for var w in server.reversed() where w.autoLeft == true && !wars.contains(where: { $0.id == w.id }) { w.html = nil; add(w) }
    }

    var total: Record3 { wars.reduce(into: Record3()) { $0.add($1.result) } }
    func record(team: String) -> Record3 { wars.filter { $0.team == team }.reduce(into: Record3()) { $0.add($1.result) } }
    func record(power: String) -> Record3 { wars.filter { $0.power == power }.reduce(into: Record3()) { $0.add($1.result) } }
    var recent: [FinishedWar] { Array(wars.prefix(Self.keepReports)) }
    func war(id: String) -> FinishedWar? { wars.first { $0.id == id } }
    /// The records for the account (POST /me/profile/wars), without the report documents.
    func uploadable() -> [[String: Any]] {
        wars.map { ["id": $0.id, "finishedAt": $0.finishedAt, "power": $0.power, "team": $0.team, "result": $0.result, "rounds": $0.rounds, "winner": $0.winner, "reason": $0.reason] }
    }
}
