import Foundation

/// The call part's own small door to the FIDUNIO database, so a call can be answered while the app's screens
/// are closed or the phone is locked. Same Firestore rules as the app (signed in as the same person).
final class FirestoreRest {
    enum Failure: Error { case notSignedIn, http(Int, String), badReply }

    private let auth: CallStore.Auth
    private var idToken = ""
    private var idTokenUntil = Date.distantPast
    private let session: URLSession

    init(auth: CallStore.Auth) {
        self.auth = auth
        let cfg = URLSessionConfiguration.ephemeral
        cfg.timeoutIntervalForRequest = 12
        cfg.waitsForConnectivity = false
        session = URLSession(configuration: cfg)
    }

    /// Simulator tests: a "demo-" project talks to the local test database instead of Google's servers.
    private var emu: String? {
        guard auth.projectId.hasPrefix("demo-"), let h = auth.emulatorHost, !h.isEmpty,
              h.range(of: "^[A-Za-z0-9.-]{1,64}$", options: .regularExpression) != nil else { return nil }
        return h
    }
    var uid: String { auth.uid }
    var installationId: String { auth.installationId }
    private var firestoreRoot: String { emu.map { "http://\($0):8080/v1" } ?? "https://firestore.googleapis.com/v1" }
    private var docsBase: String { "\(firestoreRoot)/projects/\(auth.projectId)/databases/(default)/documents" }
    private var docsName: String { "projects/\(auth.projectId)/databases/(default)/documents" }

    private func send(_ req: URLRequest) async throws -> (Int, Data) {
        let (data, resp) = try await session.data(for: req)
        return ((resp as? HTTPURLResponse)?.statusCode ?? 0, data)
    }

    /// A fresh sign-in pass for the database (Firebase ID token), from the refresh token kept in the Keychain.
    func token() async throws -> String {
        if !idToken.isEmpty && Date() < idTokenUntil { return idToken }
        guard !auth.refreshToken.isEmpty else { throw Failure.notSignedIn }
        var req = URLRequest(url: URL(string: (emu.map { "http://\($0):9099/securetoken.googleapis.com" } ?? "https://securetoken.googleapis.com") + "/v1/token?key=\(auth.apiKey)")!)
        req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        let body = "grant_type=refresh_token&refresh_token=" + (auth.refreshToken.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? "")
        req.httpBody = Data(body.utf8)
        let (code, data) = try await send(req)
        guard code == 200, let j = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let t = j["id_token"] as? String, (j["user_id"] as? String) == auth.uid else {
            throw code == 400 ? Failure.notSignedIn : Failure.http(code, String(data: data, encoding: .utf8) ?? "")
        }
        idToken = t
        idTokenUntil = Date().addingTimeInterval(TimeInterval(Int(j["expires_in"] as? String ?? "3600") ?? 3600) - 120)
        return t
    }

    private func authed(_ url: URL, method: String = "GET", json: Any? = nil) async throws -> URLRequest {
        var req = URLRequest(url: url)
        req.httpMethod = method
        req.setValue("Bearer " + (try await token()), forHTTPHeaderField: "Authorization")
        if let json = json {
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = try JSONSerialization.data(withJSONObject: json)
        }
        return req
    }

    /// Read one document; nil if it does not exist.
    func get(_ path: String) async throws -> [String: Any]? {
        let (code, data) = try await send(try await authed(URL(string: docsBase + "/" + path)!))
        if code == 404 { return nil }
        guard code == 200, let j = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            throw Failure.http(code, String(data: data, encoding: .utf8) ?? "")
        }
        return FirestoreRest.plain(fields: j["fields"] as? [String: Any] ?? [:])
    }

    /// One all-or-nothing database commit (like the app's transactions): every write succeeds, or none.
    func commit(_ writes: [[String: Any]]) async throws {
        let url = URL(string: "\(firestoreRoot)/\(docsName):commit")!
        let (code, data) = try await send(try await authed(url, method: "POST", json: ["writes": writes]))
        guard code == 200 else { throw Failure.http(code, String(data: data, encoding: .utf8) ?? "") }
    }

    /// Call a FIDUNIO server task (Firebase callable function).
    func callable(_ name: String, _ payload: [String: Any]) async throws -> [String: Any] {
        let url = URL(string: emu.map { "http://\($0):5001/\(auth.projectId)/us-central1/\(name)" } ?? "https://us-central1-\(auth.projectId).cloudfunctions.net/\(name)")!
        let (code, data) = try await send(try await authed(url, method: "POST", json: ["data": payload]))
        guard code == 200, let j = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let r = j["result"] as? [String: Any] else { throw Failure.http(code, String(data: data, encoding: .utf8) ?? "") }
        return r
    }

    // MARK: building writes

    func docName(_ path: String) -> String { docsName + "/" + path }

    /// Create a document that must not exist yet; `serverTimeFields` get the database's own clock (rules check it).
    func createWrite(_ path: String, _ fields: [String: Any], serverTimeFields: [String]) -> [String: Any] {
        var w: [String: Any] = ["update": ["name": docName(path), "fields": FirestoreRest.typed(fields: fields)],
                                "currentDocument": ["exists": false]]
        if !serverTimeFields.isEmpty {
            w["updateTransforms"] = serverTimeFields.map { ["fieldPath": FirestoreRest.quote($0), "setToServerValue": "REQUEST_TIME"] }
        }
        return w
    }

    /// Change some fields of an existing document. `fields` uses dotted paths, e.g. "parts.<uid>".
    func updateWrite(_ path: String, _ fields: [String: Any], serverTimeFields: [String]) -> [String: Any] {
        var nested: [String: Any] = [:]
        for (k, v) in fields {
            let parts = k.split(separator: ".", maxSplits: 1).map(String.init)
            if parts.count == 2 {
                var m = nested[parts[0]] as? [String: Any] ?? [:]
                m[parts[1]] = v
                nested[parts[0]] = m
            } else { nested[k] = v }
        }
        let mask = fields.keys.map { FirestoreRest.quotePath($0) }
        var w: [String: Any] = ["update": ["name": docName(path), "fields": FirestoreRest.typed(fields: nested)],
                                "updateMask": ["fieldPaths": mask],
                                "currentDocument": ["exists": true]]
        if !serverTimeFields.isEmpty {
            w["updateTransforms"] = serverTimeFields.map { ["fieldPath": FirestoreRest.quotePath($0), "setToServerValue": "REQUEST_TIME"] }
        }
        return w
    }

    // MARK: Firestore value encoding

    static func quote(_ seg: String) -> String { "`" + seg.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "`", with: "\\`") + "`" }
    static func quotePath(_ path: String) -> String { path.split(separator: ".").map { quote(String($0)) }.joined(separator: ".") }

    static func typed(_ v: Any) -> [String: Any] {
        switch v {
        case let s as String: return ["stringValue": s]
        case let b as Bool: return ["booleanValue": b]
        case let i as Int: return ["integerValue": String(i)]
        case let d as Double: return ["doubleValue": d]
        case let m as [String: Any]: return ["mapValue": ["fields": typed(fields: m)]]
        case let a as [Any]: return ["arrayValue": ["values": a.map { typed($0) }]]
        default: return ["nullValue": NSNull()]
        }
    }

    static func typed(fields: [String: Any]) -> [String: Any] {
        var out: [String: Any] = [:]
        for (k, v) in fields { out[k] = typed(v) }
        return out
    }

    static func plain(_ v: [String: Any]) -> Any {
        if let s = v["stringValue"] as? String { return s }
        if let b = v["booleanValue"] as? Bool { return b }
        if let i = v["integerValue"] as? String { return Int(i) ?? 0 }
        if let d = v["doubleValue"] as? Double { return d }
        if let t = v["timestampValue"] as? String { return t }
        if let m = v["mapValue"] as? [String: Any] { return plain(fields: m["fields"] as? [String: Any] ?? [:]) }
        if let a = v["arrayValue"] as? [String: Any] { return (a["values"] as? [[String: Any]] ?? []).map { plain($0) } }
        return NSNull()
    }

    static func plain(fields: [String: Any]) -> [String: Any] {
        var out: [String: Any] = [:]
        for (k, v) in fields { if let t = v as? [String: Any] { out[k] = plain(t) } }
        return out
    }
}
