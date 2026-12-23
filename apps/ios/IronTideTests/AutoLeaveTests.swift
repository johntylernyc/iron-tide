import XCTest
@testable import IronTide

/// The three strike rule (#219). The rule is the server's (apps/server/src/autoleave.test.ts); these check the Swift side:
/// the wording matches the web's word for word (apps/web/src/idleText.test.ts), and the bridge hands the grace period over.
/// A removal is never a loss (John, 2026-12-20): the profile only shows the server's reliability rates (#261).
final class AutoLeaveTests: XCTestCase {
    func testTimerWordingMatchesTheWeb() {
        XCTAssertEqual(OnlineService.timerNote(at: "9:00", holds: true, grace: false), "Your turn times out at 9:00.")
        XCTAssertEqual(OnlineService.timerNote(at: "9:00", holds: true, grace: true), "Grace period: play by 9:00, or the CPU takes over your seat.")
        XCTAssertEqual(OnlineService.timerNote(at: "9:00", holds: false, grace: true), "Grace period: this turn runs out at 9:00.")
        XCTAssertEqual(OnlineService.timerNote(at: "9:00", holds: false, grace: false), "This turn times out at 9:00.")
        XCTAssertNil(OnlineService.strikesNote(timeouts: 0, maxGrace: 2))
        XCTAssertEqual(OnlineService.strikesNote(timeouts: 1, maxGrace: 2), "Grace periods used in this game: 1 of 2. After that, a timeout removes you.")
        XCTAssertEqual(OnlineService.strikesNote(timeouts: 2, maxGrace: 2), "You have used all 2 grace periods in this game: the next timeout removes you.")
    }

    /// The profile's reliability rates (#261), word for word with the web's idleText.ts (JS Math.round: .5 rounds up).
    func testReliabilityRatesMatchTheWeb() {
        XCTAssertEqual(OnlineService.timeoutNote(timeouts: 1, games: 4), "25% · removed from 1 of 4 online games for not playing")
        XCTAssertEqual(OnlineService.timeoutNote(timeouts: 0, games: 1), "0% · removed from 0 of 1 online game for not playing")
        XCTAssertEqual(OnlineService.forfeitNote(forfeits: 1, games: 3), "33% · forfeited 1 of 3 online games")
        XCTAssertEqual(OnlineService.forfeitNote(forfeits: 1, games: 8), "13% · forfeited 1 of 8 online games")
        XCTAssertEqual(OnlineService.forfeitNote(forfeits: 0, games: 0), "0% · forfeited 0 of 0 online games")
        XCTAssertEqual(OnlineService.graceNote(graced: 2, games: 3), "67% · used a grace period in 2 of 3 online games")
        XCTAssertEqual(OnlineService.graceNote(graced: 1, games: 1), "100% · used a grace period in 1 of 1 online game")
    }

    @MainActor func testBridgeHandsTheGracePeriodOver() async throws {
        let engine = EngineHost()
        let state = try XCTUnwrap(engine.debugNewGameState(seed: 7))
        let view = """
        {"id":"g1","name":"Test","status":"active","version":1,"winner":null,"deadline":"2026-12-20T18:00:00.000Z","mine":["J","G"],"canUndo":false,
         "grace":true,"timeouts":1,"maxGrace":2,"config":{"turnHours":24,"groups":[["J","G"],["B","A","R"]]},"seats":[],"state":\(state)}
        """
        let exp = expectation(description: "view")
        engine.send(["kind": "serverView", "view": view], failed: nil) { vm in
            let o = vm.game?.online
            XCTAssertEqual(o?.grace, true)
            XCTAssertEqual(o?.timeouts, 1)
            XCTAssertEqual(o?.maxGrace, 2)
            exp.fulfill()
        }
        await fulfillment(of: [exp], timeout: 10)
    }
}
