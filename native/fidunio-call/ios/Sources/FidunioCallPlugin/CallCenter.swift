import Foundation
import UIKit
import AVFoundation
import CallKit
import PushKit

/// FIDUNIO call centre (iPhone/iPad). Started by the app at launch — before any screen exists — because
/// Apple wakes a closed app in the background for an incoming call and requires the call screen at once.
///
/// Incoming (works with the app closed or the phone locked):
///   Apple call wake-up -> Apple call screen at once -> Answer -> read the encrypted offer for THIS device,
///   decrypt with this device's call key, answer, store the encrypted answer and "answered" in ONE commit
///   (the first of the person's devices to answer wins; the others show "Answered on another device").
/// Outgoing (the caller is in the app, unlocked): the shared app encrypts the offer with the account key;
///   this part runs the calling engine and Apple's call system.
@objc(FidunioCallCenter)
public final class FidunioCallCenter: NSObject, PKPushRegistryDelegate, CXProviderDelegate {
    @objc public static let shared = FidunioCallCenter()

    /// Called from the app's launch code (AppDelegate). Safe to call more than once.
    @objc public static func startShared() { DispatchQueue.main.async { shared.start() } }

    struct Call {
        let uuid: UUID
        let callId: String
        var role: String              // "caller" | "callee"
        var peerName: String
        var conversationId: String
        var state: String             // "ringing" | "connecting" | "active" | "ended"
        var callerUid: String = ""
        var answered = false
        /// true only when Apple's call system took this call (a refused one is run by FIDUNIO directly)
        var callKit = false
    }

    private var started = false
    private var registry: PKPushRegistry?
    private var provider: CXProvider?
    private let controller = CXCallController()
    private(set) var voipToken = ""
    private var call: Call?
    private var media: CallMedia?
    private var poll: Timer?
    private var rest: FirestoreRest?
    /// Events for the shared app (set by the plugin when the app's screens are running).
    var emit: ((String, [String: Any]) -> Void)?
    private var pendingEvents: [(String, [String: Any])] = []
    /// Last steps of the call part (no message, key or address in it) — shown in getStatus to explain a failure.
    private(set) var traceLines: [String] = []
    func trace(_ s: String) {
        let t = ISO8601DateFormatter().string(from: Date()).suffix(9)
        traceLines.append("\(t) \(s)")
        if traceLines.count > 40 { traceLines.removeFirst(traceLines.count - 40) }
    }
    /// When Apple's call system refuses an action (the simulator does), the call still works: audio is switched on directly.
    private func manualAudio() {
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetooth])
        try? session.setActive(true)
        CallMedia.audioActivated(session)
    }

    func start() {
        guard !started else { return }
        started = true
        let cfg = CXProviderConfiguration()
        cfg.supportsVideo = false
        cfg.maximumCallGroups = 1
        cfg.maximumCallsPerCallGroup = 1
        cfg.supportedHandleTypes = [.generic]
        cfg.includesCallsInRecents = false     // owner: calls are listed in the chat, not in the Phone app
        let p = CXProvider(configuration: cfg)
        p.setDelegate(self, queue: nil)
        provider = p
        let r = PKPushRegistry(queue: .main)
        r.delegate = self
        r.desiredPushTypes = [.voIP]
        registry = r
        CallMedia.prepareAudioSession()
    }

    // MARK: events to the shared app

    func send(_ name: String, _ data: [String: Any]) {
        if let e = emit { e(name, data) } else { pendingEvents.append((name, data)); if pendingEvents.count > 20 { pendingEvents.removeFirst() } }
    }

    func flushEvents() {
        let list = pendingEvents
        pendingEvents = []
        list.forEach { emit?($0.0, $0.1) }
    }

    func stateEvent(_ reason: String = "") {
        guard let c = call else { return }
        send("callState", ["callId": c.callId, "state": c.state, "role": c.role, "peerName": c.peerName,
                           "conversationId": c.conversationId, "reason": reason])
    }

    func snapshot() -> [String: Any] {
        guard let c = call else { return ["state": "idle"] }
        return ["callId": c.callId, "state": c.state, "role": c.role, "peerName": c.peerName, "conversationId": c.conversationId]
    }

    // MARK: sign-in for the call part

    func configure(_ a: CallStore.Auth) -> Bool {
        rest = nil
        return CallStore.saveAuth(a)
    }

    func signOut() {
        CallStore.delete("auth")
        CallCrypto.deleteDeviceKey()
        rest = nil
    }

    private func db() -> FirestoreRest? {
        if let r = rest { return r }
        guard let a = CallStore.loadAuth() else { return nil }
        rest = FirestoreRest(auth: a)
        return rest
    }

    // MARK: PushKit (Apple call wake-up)

    public func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) {
        voipToken = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
        send("voipToken", ["token": voipToken])
    }

    public func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
        voipToken = ""
        send("voipToken", ["token": ""])
    }

    public func pushRegistry(_ registry: PKPushRegistry, didReceiveIncomingPushWith payload: PKPushPayload, for type: PKPushType, completion: @escaping () -> Void) {
        let d = payload.dictionaryPayload
        incoming(callId: d["callId"] as? String ?? "", callerName: d["callerName"] as? String ?? "FIDUNIO",
                 conversationId: d["conversationId"] as? String ?? "", completion: completion)
    }

    /// Same path as an Apple wake-up (also used by the simulator checks, where Apple wake-ups cannot arrive).
    func incoming(callId: String, callerName: String, conversationId: String, completion: @escaping () -> Void) {
        incoming(callId: callId, callerName: callerName, conversationId: conversationId, testWithoutCallScreen: false, completion: completion)
    }

    /// testWithoutCallScreen: simulator checks only — the simulator's Apple call screen often refuses calls, so the
    /// call is then kept ringing inside FIDUNIO to test everything after it. A real wake-up never uses this.
    func incoming(callId: String, callerName: String, conversationId: String, testWithoutCallScreen: Bool, completion: @escaping () -> Void) {
        start()
        let uuid = UUID()
        let update = CXCallUpdate()
        update.remoteHandle = CXHandle(type: .generic, value: String(callerName.prefix(80)))
        update.localizedCallerName = String(callerName.prefix(80))
        update.hasVideo = false
        update.supportsHolding = false
        update.supportsGrouping = false
        update.supportsUngrouping = false
        update.supportsDTMF = false
        let busy = call != nil
        let valid = callId.range(of: "^[A-Za-z0-9_-]{1,128}$", options: .regularExpression) != nil
        // Apple rule: EVERY call wake-up must show the call screen — even one we will end at once.
        provider?.reportNewIncomingCall(with: uuid, update: update) { [weak self] error in
            completion()
            guard let self = self else { return }
            if let error = error {
                self.trace("Apple call screen refused the incoming call: \(error)")
                if !testWithoutCallScreen { return }   // a real phone: e.g. Do Not Disturb — it does not ring
                self.trace("simulator check: ringing inside FIDUNIO without Apple's call screen")
            }
            self.trace("incoming call shown")
            if busy || !valid {
                self.provider?.reportCall(with: uuid, endedAt: Date(), reason: .failed)
                return
            }
            self.call = Call(uuid: uuid, callId: callId, role: "callee", peerName: callerName, conversationId: conversationId, state: "ringing")
            self.call?.callKit = (error == nil)
            self.stateEvent()
            self.startPolling()
        }
    }

    // MARK: watching the call in the database

    private func startPolling() {
        // A timer only runs on a thread that keeps running: always the main one (27 Dec 2026: for the CALLER
        // it was set up off the main thread and never fired, so a call nobody answered kept "Calling...").
        guard Thread.isMainThread else { DispatchQueue.main.async { [weak self] in self?.startPolling() }; return }
        guard call != nil else { return }   // the call already ended before the main thread got here
        poll?.invalidate()
        poll = Timer.scheduledTimer(withTimeInterval: 2.0, repeats: true) { [weak self] _ in self?.checkCall() }
        checkCall()
    }

    /// The timer belongs to the main thread, so it is also stopped there.
    private func stopPolling() {
        guard Thread.isMainThread else { DispatchQueue.main.async { [weak self] in self?.stopPolling() }; return }
        poll?.invalidate(); poll = nil
    }

    private var checking = false
    private func checkCall() {
        guard !checking, let c = call, let r = db() else {
            if call != nil && db() == nil { end(reason: .failed, why: "not-signed-in", update: false) }
            return
        }
        checking = true
        Task { @MainActor in
            defer { self.checking = false }
            let doc: [String: Any]
            do { guard let d = try await r.get("calls/\(c.callId)") else { self.trace("call not found"); return }; doc = d }
            catch { self.trace("database check failed: \(error)"); return }
            guard self.call?.callId == c.callId else { return }
            let state = doc["state"] as? String ?? ""
            let parts = doc["parts"] as? [String: Any] ?? [:]
            self.call?.callerUid = doc["callerUid"] as? String ?? ""
            if state == "ended" {
                self.trace("the database says the call ended (\(doc["endReason"] as? String ?? "?"))")
                let reason = doc["endReason"] as? String ?? "hangup"
                self.end(reason: c.state == "ringing" && c.role == "callee" ? .unanswered : .remoteEnded, why: reason, update: false)
            } else if state == "active" && c.role == "callee" && !c.answered && (parts[r.uid] as? String) == "joined" {
                // Answered on another of this person's devices.
                self.end(reason: .answeredElsewhere, why: "answered-elsewhere", update: false)
            } else if state == "ringing", let created = doc["createdAt"] as? String, let t = ISO8601DateFormatter.fidunioDate(created),
                      Date().timeIntervalSince(t) > 47, c.state == "ringing" {
                self.end(reason: .unanswered, why: "missed", update: c.role == "caller")
            }
        }
    }

    // MARK: CXProviderDelegate

    public func providerDidReset(_ provider: CXProvider) {
        trace("Apple call system reset")
        // A call Apple's call system never took (it refused it) is not part of the reset: it goes on.
        if call?.callKit == true { finish(why: "failed", update: true) }
    }

    public func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
        guard var c = call, c.uuid == action.callUUID, c.role == "callee" else { action.fail(); return }
        c.answered = true
        c.state = "connecting"
        call = c
        action.fulfill()
        stateEvent()
        Task { @MainActor in await self.answer(c) }
    }

    public func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
        action.fulfill()
        guard let c = call, c.uuid == action.callUUID else { return }
        let why: String
        if c.role == "callee" && !c.answered { why = "declined" }
        else if c.role == "caller" && c.state == "ringing" { why = "cancelled" }
        else { why = "hangup" }
        finish(why: why, update: true)
    }

    public func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) {
        media?.setMuted(action.isMuted)
        send("muted", ["muted": action.isMuted])
        action.fulfill()
    }

    public func provider(_ provider: CXProvider, perform action: CXStartCallAction) {
        action.fulfill()
        provider.reportOutgoingCall(with: action.callUUID, startedConnectingAt: Date())
    }

    public func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) { CallMedia.audioActivated(audioSession) }
    public func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) { CallMedia.audioDeactivated(audioSession) }

    // MARK: answering (works on a locked phone)

    private func answer(_ c: Call) async {
        guard let r = db() else { end(reason: .failed, why: "not-signed-in", update: false); return }
        do {
            guard let doc = try await r.get("calls/\(c.callId)"), (doc["state"] as? String) == "ringing" else {
                end(reason: .remoteEnded, why: "ended", update: false); return
            }
            let callerUid = doc["callerUid"] as? String ?? ""
            let me = r.uid, device = r.installationId
            guard let offerDoc = try await r.get("calls/\(c.callId)/sig/offer-\(device)"),
                  let env = offerDoc["env"] as? [String: Any],
                  let pub = try await r.get("e2eePublicKeys/\(callerUid)"),
                  let jwk = (pub["publicJwk"] as? [String: Any]) ?? (pub["jwk"] as? [String: Any]) else {
                throw NSError(domain: "FidunioCall", code: 10, userInfo: [NSLocalizedDescriptionKey: "No call setup for this device."])
            }
            let mine = try CallCrypto.deviceKey()
            let callerKey = try CallCrypto.publicKey(fromJwk: jwk)
            let offerInfo = CallCrypto.info("offer", c.callId, device)
            let offer = String(decoding: try CallCrypto.open(env, key: try CallCrypto.key(mine, callerKey, offerInfo), info: offerInfo), as: UTF8.self)
            let relay = (try? await r.callable("callIceServersV1", ["callId": c.callId]))?["iceServers"] as? [[String: Any]] ?? []
            let m = CallMedia()
            m.onState = { [weak self] s in self?.mediaState(s) }
            try m.open(iceServers: relay)
            media = m
            let answerSdp = try await m.makeAnswer(offer: offer)
            let answerInfo = CallCrypto.info("answer", c.callId, device)
            let sealed = try CallCrypto.seal(Data(answerSdp.utf8), key: try CallCrypto.key(mine, callerKey, answerInfo), info: answerInfo)
            // ONE commit: the encrypted answer + "answered". If another of my devices answered first, the rules refuse both.
            try await r.commit([
                r.createWrite("calls/\(c.callId)/sig/answer-\(device)", ["fromUid": me, "toUid": callerUid, "kind": "answer", "env": sealed.merging(["device": device]) { a, _ in a }], serverTimeFields: ["createdAt"]),
                r.updateWrite("calls/\(c.callId)", ["state": "active", "parts.\(me)": "joined"], serverTimeFields: ["answeredAt"])
            ])
        } catch {
            trace("answer failed: \(error)")
            // Refused commit after someone else answered -> "Answered on another device"; anything else -> failed.
            if let latest = try? await r.get("calls/\(c.callId)"), (latest["state"] as? String) == "active" {
                end(reason: .answeredElsewhere, why: "answered-elsewhere", update: false)
            } else {
                end(reason: .failed, why: "failed", update: true)
            }
        }
    }

    private func mediaState(_ s: String) {
        trace("engine: \(s)")
        guard var c = call else { return }
        if s == "connected" && c.state != "active" {
            c.state = "active"
            call = c
            if c.role == "caller" { provider?.reportOutgoingCall(with: c.uuid, connectedAt: Date()) }
            stateEvent()
        } else if s == "failed" {
            finish(why: "failed", update: true)
        }
    }

    // MARK: outgoing (the shared app is open and unlocked)

    /// Start Apple's call system for an outgoing call and make the offer. Returns the complete offer text;
    /// the shared app encrypts it for each of the other person's devices.
    func startOutgoing(callId: String, peerName: String, conversationId: String, iceServers: [[String: Any]]) async throws -> String {
        guard call == nil else { throw NSError(domain: "FidunioCall", code: 20, userInfo: [NSLocalizedDescriptionKey: "Another call is in progress."]) }
        start()
        let uuid = UUID()
        call = Call(uuid: uuid, callId: callId, role: "caller", peerName: peerName, conversationId: conversationId, state: "ringing")
        let handle = CXHandle(type: .generic, value: String(peerName.prefix(80)))
        let action = CXStartCallAction(call: uuid, handle: handle)
        action.isVideo = false
        do { try await controller.request(CXTransaction(action: action)); call?.callKit = true }
        catch { trace("Apple call system refused the outgoing call (\(error)); audio switched on directly"); manualAudio() }
        let u = CXCallUpdate()
        u.remoteHandle = handle
        u.localizedCallerName = String(peerName.prefix(80))
        provider?.reportCall(with: uuid, updated: u)
        let m = CallMedia()
        m.onState = { [weak self] s in self?.mediaState(s) }
        try m.open(iceServers: iceServers)
        media = m
        stateEvent()
        startPolling()
        let offer = try await m.makeOffer()
        trace("offer ready (\(iceServers.count) relay entries)")
        return offer
    }

    func takeAnswer(callId: String, sdp: String) async throws {
        guard let c = call, c.callId == callId, let m = media else { throw NSError(domain: "FidunioCall", code: 21) }
        if c.state == "ringing" { call?.state = "connecting"; stateEvent() }
        trace("answer received")
        try await m.takeAnswer(sdp)
        trace("answer taken by the engine")
    }

    // MARK: ending

    /// End from the shared app (Hang up button) or from Apple's call screen.
    func hangUp(callId: String) {
        guard let c = call, c.callId == callId else { return }
        let action = CXEndCallAction(call: c.uuid)
        controller.request(CXTransaction(action: action)) { [weak self] error in
            if let error = error { DispatchQueue.main.async { self?.trace("Apple call system refused hang-up (\(error)); ended directly"); self?.provider?.reportCall(with: c.uuid, endedAt: Date(), reason: .remoteEnded); self?.finish(why: c.role == "callee" && !c.answered ? "declined" : (c.state == "ringing" && c.role == "caller" ? "cancelled" : "hangup"), update: true) } }
        }
    }

    private func end(reason: CXCallEndedReason, why: String, update: Bool) {
        guard let c = call else { return }
        provider?.reportCall(with: c.uuid, endedAt: Date(), reason: reason)
        finish(why: why, update: update)
    }

    private func finish(why: String, update: Bool) {
        guard var c = call else { return }
        trace("call ended here: \(why) (was \(c.state), \(c.role))")
        stopPolling()
        media?.close(); media = nil
        c.state = "ended"
        call = nil
        send("callState", ["callId": c.callId, "state": "ended", "role": c.role, "peerName": c.peerName,
                           "conversationId": c.conversationId, "reason": why])
        guard update, let r = db() else { return }
        let me = r.uid
        let endReason = ["declined", "cancelled", "missed", "failed"].contains(why) ? why : "hangup"
        var fields: [String: Any] = ["state": "ended", "endReason": endReason, "parts.\(me)": why == "declined" ? "declined" : "left"]
        Task {
            try? await r.commit([r.updateWrite("calls/\(c.callId)", fields, serverTimeFields: ["endedAt"])])
        }
    }

    func setMuted(_ muted: Bool) {
        guard let c = call else { return }
        controller.request(CXTransaction(action: CXSetMutedCallAction(call: c.uuid, muted: muted))) { [weak self] error in
            if error != nil { DispatchQueue.main.async { self?.media?.setMuted(muted); self?.send("muted", ["muted": muted]) } }
        }
    }

    func setSpeaker(_ on: Bool) { media?.setSpeaker(on) }

    /// Simulator checks only: Answer / Decline exactly as if tapped on Apple's call screen (same actions, same path).
    func testAnswer() {
        guard let c = call, c.role == "callee" else { return }
        controller.request(CXTransaction(action: CXAnswerCallAction(call: c.uuid))) { [weak self] error in
            guard let self = self, let error = error else { return }
            DispatchQueue.main.async {
                self.trace("Apple call system refused Answer (\(error)); answered directly")
                guard var cc = self.call, cc.uuid == c.uuid, !cc.answered else { return }
                cc.answered = true; cc.state = "connecting"; self.call = cc
                self.manualAudio(); self.stateEvent()
                Task { @MainActor in await self.answer(cc) }
            }
        }
    }
    func testDecline() {
        guard let c = call else { return }
        controller.request(CXTransaction(action: CXEndCallAction(call: c.uuid))) { [weak self] error in
            guard let self = self, let error = error else { return }
            DispatchQueue.main.async {
                self.trace("Apple call system refused Decline (\(error)); ended directly")
                guard let cc = self.call, cc.uuid == c.uuid else { return }
                self.provider?.reportCall(with: cc.uuid, endedAt: Date(), reason: .remoteEnded)
                self.finish(why: cc.role == "callee" && !cc.answered ? "declined" : "hangup", update: true)
            }
        }
    }

    func counters() async -> [String: Int] { await media?.counters() ?? [:] }

    func deviceCallKey() throws -> [String: String] { CallCrypto.publicJwk(try CallCrypto.deviceKey()) }
}

extension ISO8601DateFormatter {
    /// Database times look like 2026-12-26T23:01:02.123456Z; the fraction is dropped (whole seconds are enough).
    static func fidunioDate(_ s: String) -> Date? {
        var t = s
        if let dot = t.firstIndex(of: "."), let z = t.lastIndex(where: { $0 == "Z" || $0 == "+" }) , dot < z { t.removeSubrange(dot..<z) }
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime]
        return f.date(from: t)
    }
}
