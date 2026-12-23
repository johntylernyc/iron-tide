import XCTest
@testable import IronTide

/// Leave any online game (0.3.2, #213). The route is the server's (apps/server/src/lobby.test.ts); these check that the
/// in-game Leave and the home screen's Leave say the same as the web (apps/web/src/leave.test.tsx).
final class LeaveGameTests: XCTestCase {
    func testLeaveSaysWhatTheWebSays() {
        XCTAssertEqual(OnlineService.leaveNote, "Your powers go to the CPU (in a lobby, your seat opens up) and the game comes off your list. You stop getting its notifications.")
        XCTAssertEqual(SettingsView.leaveTitle("Blitz"), "Leave \"Blitz\"?")
    }

    /// Leave from a running game is a Forfeit (#261); lobbies and finished games are still left (web: lobbyCopy.ts).
    func testForfeitSaysWhatTheWebSays() {
        XCTAssertEqual(OnlineService.forfeitWarning, "Your powers go to the CPU and the game comes off your list. A forfeit doesn't count as a loss, but it shows in your profile's forfeit rate.")
        XCTAssertEqual(SettingsView.forfeitTitle("Blitz"), "Forfeit \"Blitz\"?")
        XCTAssertEqual(SettingsView.leaveTitle("Blitz", status: "active"), "Forfeit \"Blitz\"?")
        XCTAssertEqual(SettingsView.leaveTitle("Blitz", status: "lobby"), "Leave \"Blitz\"?")
        XCTAssertEqual(SettingsView.leaveTitle("Blitz", status: "finished"), "Leave \"Blitz\"?")
        XCTAssertEqual(OnlineService.leaveWord("active"), "Forfeit")
        XCTAssertEqual(OnlineService.leaveWord("lobby"), "Leave")
        XCTAssertEqual(OnlineService.leaveWord("finished"), "Leave")
        XCTAssertEqual(OnlineService.leaveMessage("active"), OnlineService.forfeitWarning)
        XCTAssertEqual(OnlineService.leaveMessage("finished"), OnlineService.leaveNote)
    }
}
