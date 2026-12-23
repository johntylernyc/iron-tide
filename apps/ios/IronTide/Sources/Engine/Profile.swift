// The player's profile: finished wars kept on this device (Documents/ironTide.profile.json). Signed in, each war's record
// and line (never the report document) goes to the account once (OnlineService.syncProfile), so the profile follows the
// player to other devices.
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
    /// The war's line for the play-style analytics (packages/warbook statline.ts, #261), kept exactly as the bridge built
    /// it and sent with the record. Missing on wars finished before 0.4.4.
    var line: JSONValue?

    /// The bridge stamps JavaScript ISO times, which carry milliseconds.
    var date: Date {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f.date(from: finishedAt) ?? ISO8601DateFormatter().date(from: finishedAt) ?? .distantPast
    }
}

/// Any JSON value, kept as-is (decode then encode gives the same JSON back). For data only the bridge and server read.
enum JSONValue: Codable, Sendable, Equatable {
    case null, bool(Bool), number(Double), string(String), array([JSONValue]), object([String: JSONValue])

    init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        if c.decodeNil() { self = .null }
        else if let b = try? c.decode(Bool.self) { self = .bool(b) }
        else if let n = try? c.decode(Double.self) { self = .number(n) }
        else if let s = try? c.decode(String.self) { self = .string(s) }
        else if let a = try? c.decode([JSONValue].self) { self = .array(a) }
        else { self = .object(try c.decode([String: JSONValue].self)) }
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.singleValueContainer()
        switch self {
        case .null: try c.encodeNil()
        case .bool(let b): try c.encode(b)
        case .number(let n): try c.encode(n)
        case .string(let s): try c.encode(s)
        case .array(let a): try c.encode(a)
        case .object(let o): try c.encode(o)
        }
    }
}

/// The account's reliability (GET /me/profile, #261): forfeits, removals for not playing and grace periods, out of every
/// online game the player started. Never part of the record: neither a forfeit nor a removal is a loss.
struct Reliability: Equatable, Decodable { let games, forfeits, timeouts, graced: Int; let turnMinutes: Double? }

/// The play-style analytics (#261), exactly as packages/warbook analytics.ts builds them: GET /me/profile's and
/// GET /players/:id/profile's `analytics`, or the bridge's `profileAnalytics` kind for the wars on this device. Every
/// figure and every sentence is worked out in TypeScript; the app only draws them (UI/PlayStyleView.swift).
struct ProfileAnalytics: Decodable, Equatable, Sendable {
    /// Keyed by scope: "all", "Axis", "Allies" or a power id. A scope with no wars is missing.
    let online: [String: ScopeView]
    let all: [String: ScopeView]
    static let empty = ProfileAnalytics(online: [:], all: [:])

    struct ScopeView: Decodable, Equatable, Sendable {
        let analytics: Analytics
        /// Metric key to percentile (0–100); empty before the player qualifies for this view.
        let percentiles: [String: Int?]
        let report: [String]
        let story: String
    }
    struct Analytics: Decodable, Equatable, Sendable {
        let scope: String
        let wars, wins, losses, draws: Int
        let winLow, winHigh: Double?
        let metrics: [String: Double?]
        let incomeCurve: [Double]
        let baselineCurve: [Double]?
        let spendMix: Spend
        let powers: [PowerRow]
        let fights: [FightSpot]
        let firstCapitalRound: Double?
        let comebacks, closeWars, closeWins: Int
        func metric(_ key: String) -> Double? { metrics[key] ?? nil }
    }
    struct Spend: Decodable, Equatable, Sendable { let land, air, sea, research, facilities: Double }
    struct PowerRow: Decodable, Equatable, Sendable { let power: String; let wars, wins: Int; let winRate: Double? }
    struct FightSpot: Decodable, Equatable, Sendable { let loc: String; let attacks, defenses, won, lost: Int }

    /// "online" or "all".
    func views(_ source: String) -> [String: ScopeView] { source == "online" ? online : all }
}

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
    /// Signed in: the account's reliability rates (not stored on the device).
    var reliability: Reliability?
    /// Signed in: the account's play-style analytics, with percentiles (GET /me/profile). Nil: use the device's wars.
    var analytics: ProfileAnalytics?
    /// The war lines kept on this device, for the bridge's `profileAnalytics` (signed out or offline).
    var lines: [JSONValue] { wars.compactMap(\.line) }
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

    var total: Record3 { wars.reduce(into: Record3()) { $0.add($1.result) } }
    func record(team: String) -> Record3 { wars.filter { $0.team == team }.reduce(into: Record3()) { $0.add($1.result) } }
    func record(power: String) -> Record3 { wars.filter { $0.power == power }.reduce(into: Record3()) { $0.add($1.result) } }
    var recent: [FinishedWar] { Array(wars.prefix(Self.keepReports)) }
    func war(id: String) -> FinishedWar? { wars.first { $0.id == id } }
    /// The wars not yet sent to the account (`sent` holds the ids already sent), oldest first.
    static func unsent(_ wars: [FinishedWar], sent: Set<String>) -> [FinishedWar] { wars.reversed().filter { !sent.contains($0.id) } }
    /// A war's record for the account (POST /me/profile/wars): everything, line included, except the report document.
    static func uploadable(_ war: FinishedWar) -> [String: Any] {
        var w = war; w.html = nil
        guard let data = try? JSONEncoder().encode(w), let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return [:] }
        return obj
    }
}
