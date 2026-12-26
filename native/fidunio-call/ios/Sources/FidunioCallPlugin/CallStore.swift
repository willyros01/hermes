import Foundation
import Security

/// FIDUNIO call data kept in the iPhone's Keychain (never in the screen layer, never backed up to other devices).
/// - "callKey": this device's own call key (secret half). Made once; deleted at sign-out.
/// - "auth": what the call part needs to reach the FIDUNIO database while the app is closed
///   (project, public Firebase web key, user id, this install's id, sign-in refresh token). Deleted at sign-out.
enum CallStore {
    private static let service = "io.github.willyros01.fidunio.call"

    static func save(_ account: String, _ data: Data) -> Bool {
        let base: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                   kSecAttrService as String: service,
                                   kSecAttrAccount as String: account]
        SecItemDelete(base as CFDictionary)
        var add = base
        add[kSecValueData as String] = data
        // Readable after the phone has been unlocked once since it was switched on, so a call can be
        // answered from the lock screen. Never leaves this device.
        add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(add as CFDictionary, nil) == errSecSuccess
    }

    static func load(_ account: String) -> Data? {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                kSecAttrService as String: service,
                                kSecAttrAccount as String: account,
                                kSecReturnData as String: true,
                                kSecMatchLimit as String: kSecMatchLimitOne]
        var out: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess else { return nil }
        return out as? Data
    }

    static func delete(_ account: String) {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                kSecAttrService as String: service,
                                kSecAttrAccount as String: account]
        SecItemDelete(q as CFDictionary)
    }

    struct Auth: Codable {
        var projectId: String
        var apiKey: String
        var uid: String
        var installationId: String
        var refreshToken: String
        /// Simulator tests only: the local test database ("demo-" projects only; ignored otherwise).
        var emulatorHost: String?
    }

    static func saveAuth(_ a: Auth) -> Bool {
        guard let d = try? JSONEncoder().encode(a) else { return false }
        return save("auth", d)
    }

    static func loadAuth() -> Auth? {
        guard let d = load("auth") else { return nil }
        return try? JSONDecoder().decode(Auth.self, from: d)
    }
}
