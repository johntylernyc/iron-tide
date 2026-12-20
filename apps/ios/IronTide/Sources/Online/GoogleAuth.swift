// Sign in with Google through Google's own SDK (GoogleSignIn-iOS), used by the sign-in sheet and by a suspended
// account's re-confirmation. The client id is `GIDClientID` in Info.plist (GOOGLE_IOS_CLIENT_ID in project.yml); the
// server accepts it as an audience through its own GOOGLE_IOS_CLIENT_ID. Web counterpart: Google Identity Services in
// apps/web/src/Account.tsx. Same POST /auth/google, same account (Google's `sub` is the same for every client).
import GoogleSignIn
import UIKit

enum GoogleAuth {
    /// A fresh Google sign-in: the ID token and the raw nonce it carries (the server compares Google's nonce as sent).
    /// Nil when the player closed Google's sheet.
    @MainActor static func signIn() async throws -> (idToken: String, nonce: String)? {
        guard let presenter = topViewController() else { throw GoogleAuthError.noWindow }
        let nonce = ServerClient.makeNonce()
        do {
            let result = try await GIDSignIn.sharedInstance.signIn(withPresenting: presenter, hint: nil, additionalScopes: nil, nonce: nonce)
            guard let token = result.user.idToken?.tokenString else { throw GoogleAuthError.noToken }
            return (token, nonce)
        } catch GIDSignInError.canceled {
            return nil
        }
    }

    /// Google's sheet hands back to the app through the reversed client id URL scheme (CFBundleURLTypes).
    @MainActor static func handle(_ url: URL) -> Bool { GIDSignIn.sharedInstance.handle(url) }

    /// Forgets Google's own sign-in on this device, so the next sign-in lets the player pick an account.
    @MainActor static func signOut() { GIDSignIn.sharedInstance.signOut() }

    /// Google's sheet has to be presented from whatever is on top, often the sign-in sheet itself.
    @MainActor private static func topViewController() -> UIViewController? {
        var top = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first?.rootViewController
        while let next = top?.presentedViewController { top = next }
        return top
    }
}

enum GoogleAuthError: LocalizedError {
    case noWindow, noToken
    var errorDescription: String? {
        switch self {
        case .noWindow: "Google sign-in couldn't open. Try again."
        case .noToken: "Google didn't return a sign-in token. Try again."
        }
    }
}
