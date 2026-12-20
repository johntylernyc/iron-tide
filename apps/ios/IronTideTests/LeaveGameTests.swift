import XCTest
@testable import IronTide

/// Leave any online game (0.3.2, #213). The route is the server's (apps/server/src/lobby.test.ts); these check that the
/// in-game Leave and the home screen's Leave say the same as the web (apps/web/src/leave.test.tsx).
final class LeaveGameTests: XCTestCase {
    func testLeaveSaysWhatTheWebSays() {
        XCTAssertEqual(OnlineService.leaveNote, "Your powers go to the CPU (in a lobby, your seat opens up) and the game comes off your list. You stop getting its notifications.")
        XCTAssertEqual(SettingsView.leaveTitle("Blitz"), "Leave \"Blitz\"?")
    }
}
