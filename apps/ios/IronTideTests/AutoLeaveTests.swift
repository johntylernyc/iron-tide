import XCTest
@testable import IronTide

/// The three strike rule (#219). The rule is the server's (apps/server/src/autoleave.test.ts); these check the Swift side:
/// the wording matches the web's word for word (apps/web/src/idleText.test.ts), the profile takes the server's auto-left
/// losses, and the bridge hands the grace period over.
final class AutoLeaveTests: XCTestCase {
    func testTimerWordingMatchesTheWeb() {
        XCTAssertEqual(OnlineService.timerNote(at: "9:00", holds: true, grace: false), "Your turn times out at 9:00.")
        XCTAssertEqual(OnlineService.timerNote(at: "9:00", holds: true, grace: true), "Grace period: play by 9:00, or the CPU takes over your seat and it counts as a loss.")
        XCTAssertEqual(OnlineService.timerNote(at: "9:00", holds: false, grace: true), "Grace period: this turn runs out at 9:00.")
        XCTAssertEqual(OnlineService.timerNote(at: "9:00", holds: false, grace: false), "This turn times out at 9:00.")
        XCTAssertNil(OnlineService.strikesNote(timeouts: 0, maxGrace: 2))
        XCTAssertEqual(OnlineService.strikesNote(timeouts: 1, maxGrace: 2), "Grace periods used in this game: 1 of 2. After that, a timeout removes you.")
        XCTAssertEqual(OnlineService.strikesNote(timeouts: 2, maxGrace: 2), "You have used all 2 grace periods in this game: the next timeout removes you.")
        XCTAssertEqual(OnlineService.autoLeaveNote(left: 1, games: 4), "25% · removed from 1 of 4 online games for not playing")
        XCTAssertEqual(OnlineService.autoLeaveNote(left: 0, games: 1), "0% · removed from 0 of 1 online game for not playing")
        XCTAssertEqual(ProfileCard.autoLeftLabel, "removed for not playing")
    }

    func testServerWarsDecodeWithAndWithoutAutoLeft() throws {
        let json = """
        [{"id":"online:g1","finishedAt":"2026-12-20T10:00:00.000Z","power":"J","team":"Axis","result":"loss","rounds":3,"winner":"","reason":"Removed","autoLeft":true},
         {"id":"online:g2","finishedAt":"2026-12-19T10:00:00.000Z","power":"B","team":"Allies","result":"win","rounds":9,"winner":"Allies","reason":""}]
        """
        let wars = try JSONDecoder().decode([FinishedWar].self, from: Data(json.utf8))
        XCTAssertEqual(wars.map(\.autoLeft), [true, nil])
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
