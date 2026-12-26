import Foundation
import CryptoKit

/// End-to-end encryption of call setup details (CALLS-PLAN.md, owner decision "A").
/// Must match call-crypto.js byte for byte:
///   key  = HKDF-SHA256(ECDH-P256 shared x, salt "fidunio-call-v1", info "<label>|<callId>|<deviceId>", 32 bytes)
///   seal = AES-256-GCM, 12-byte random iv, additional data = info; envelope {v:1, iv, ct} (base64url, ct includes the tag)
enum CallCrypto {
    static let salt = Data("fidunio-call-v1".utf8)

    enum Failure: Error { case badKey, badEnvelope, openFailed }

    /// This device's call key: made once, kept in the Keychain.
    static func deviceKey() throws -> P256.KeyAgreement.PrivateKey {
        if let raw = CallStore.load("callKey"), let k = try? P256.KeyAgreement.PrivateKey(rawRepresentation: raw) { return k }
        let k = P256.KeyAgreement.PrivateKey()
        guard CallStore.save("callKey", k.rawRepresentation) else { throw Failure.badKey }
        return k
    }

    static func hasDeviceKey() -> Bool { CallStore.load("callKey") != nil }

    static func deleteDeviceKey() { CallStore.delete("callKey") }

    static func b64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }

    static func unb64url(_ s: String) -> Data? {
        var t = s.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while t.count % 4 != 0 { t += "=" }
        return Data(base64Encoded: t)
    }

    /// Public half as a JWK {kty, crv, x, y} — the same shape as FIDUNIO account public keys.
    static func publicJwk(_ k: P256.KeyAgreement.PrivateKey) -> [String: String] {
        let raw = k.publicKey.rawRepresentation   // x || y, 64 bytes
        return ["kty": "EC", "crv": "P-256", "x": b64url(raw.prefix(32)), "y": b64url(raw.suffix(32))]
    }

    static func publicKey(fromJwk jwk: [String: Any]) throws -> P256.KeyAgreement.PublicKey {
        guard (jwk["kty"] as? String) == "EC", (jwk["crv"] as? String) == "P-256",
              let xs = jwk["x"] as? String, let ys = jwk["y"] as? String,
              let x = unb64url(xs), let y = unb64url(ys), x.count == 32, y.count == 32 else { throw Failure.badKey }
        return try P256.KeyAgreement.PublicKey(rawRepresentation: x + y)
    }

    static func info(_ label: String, _ callId: String, _ deviceId: String) -> Data { Data("\(label)|\(callId)|\(deviceId)".utf8) }

    static func key(_ mine: P256.KeyAgreement.PrivateKey, _ peer: P256.KeyAgreement.PublicKey, _ info: Data) throws -> SymmetricKey {
        let shared = try mine.sharedSecretFromKeyAgreement(with: peer)
        return shared.hkdfDerivedSymmetricKey(using: SHA256.self, salt: salt, sharedInfo: info, outputByteCount: 32)
    }

    static func seal(_ plain: Data, key: SymmetricKey, info: Data) throws -> [String: Any] {
        let box = try AES.GCM.seal(plain, using: key, authenticating: info)
        let iv = Data(box.nonce)
        return ["v": 1, "iv": b64url(iv), "ct": b64url(box.ciphertext + box.tag)]
    }

    static func open(_ env: [String: Any], key: SymmetricKey, info: Data) throws -> Data {
        guard (env["v"] as? Int ?? Int(env["v"] as? String ?? "")) == 1,
              let ivs = env["iv"] as? String, let cts = env["ct"] as? String,
              let iv = unb64url(ivs), let ct = unb64url(cts), iv.count == 12, ct.count > 16 else { throw Failure.badEnvelope }
        do {
            let box = try AES.GCM.SealedBox(nonce: AES.GCM.Nonce(data: iv), ciphertext: ct.prefix(ct.count - 16), tag: ct.suffix(16))
            return try AES.GCM.open(box, using: key, authenticating: info)
        } catch { throw Failure.openFailed }
    }
}
