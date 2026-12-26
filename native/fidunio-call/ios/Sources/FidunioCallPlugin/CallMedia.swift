import Foundation
import AVFoundation
import WebRTC

/// The calling engine (Google's WebRTC, built into the app): one voice connection, phone to phone.
/// Sound is encrypted phone to phone by the engine itself. Audio runs only while Apple's call system
/// has switched the phone's audio on for the call (manual audio), so it keeps working on a locked phone.
final class CallMedia: NSObject, RTCPeerConnectionDelegate {
    private static var sslReady = false
    private static let factory: RTCPeerConnectionFactory = {
        if !sslReady { RTCInitializeSSL(); sslReady = true }
        return RTCPeerConnectionFactory(encoderFactory: RTCDefaultVideoEncoderFactory(), decoderFactory: RTCDefaultVideoDecoderFactory())
    }()

    private var pc: RTCPeerConnection?
    private var track: RTCAudioTrack?
    private var gatherWaiters: [CheckedContinuation<Void, Never>] = []
    private var gatheringDone = false
    var onState: ((String) -> Void)?   // "connecting" | "connected" | "failed" | "closed"

    static func prepareAudioSession() {
        let s = RTCAudioSession.sharedInstance()
        s.useManualAudio = true
        s.isAudioEnabled = false
        let cfg = RTCAudioSessionConfiguration.webRTC()
        cfg.category = AVAudioSession.Category.playAndRecord.rawValue
        cfg.mode = AVAudioSession.Mode.voiceChat.rawValue
        cfg.categoryOptions = [.allowBluetooth, .allowBluetoothA2DP]
        s.lockForConfiguration()
        try? s.setConfiguration(cfg)
        s.unlockForConfiguration()
    }

    static func audioActivated(_ session: AVAudioSession) {
        let s = RTCAudioSession.sharedInstance()
        s.audioSessionDidActivate(session)
        s.isAudioEnabled = true
    }

    static func audioDeactivated(_ session: AVAudioSession) {
        let s = RTCAudioSession.sharedInstance()
        s.audioSessionDidDeactivate(session)
        s.isAudioEnabled = false
    }

    /// Start a voice connection with the given relay list ({urls, username?, credential?}).
    func open(iceServers: [[String: Any]]) throws {
        let cfg = RTCConfiguration()
        cfg.iceServers = iceServers.compactMap { s in
            let urls = (s["urls"] as? [String]) ?? ((s["urls"] as? String).map { [$0] } ?? [])
            guard !urls.isEmpty else { return nil }
            return RTCIceServer(urlStrings: urls, username: s["username"] as? String, credential: s["credential"] as? String)
        }
        if cfg.iceServers.isEmpty { cfg.iceServers = [RTCIceServer(urlStrings: ["stun:stun.cloudflare.com:3478"])] }
        cfg.sdpSemantics = .unifiedPlan
        cfg.continualGatheringPolicy = .gatherOnce
        cfg.bundlePolicy = .maxBundle
        cfg.rtcpMuxPolicy = .require
        let constraints = RTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil)
        guard let pc = CallMedia.factory.peerConnection(with: cfg, constraints: constraints, delegate: self) else {
            throw NSError(domain: "FidunioCall", code: 1, userInfo: [NSLocalizedDescriptionKey: "The calling engine could not start."])
        }
        let source = CallMedia.factory.audioSource(with: RTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil))
        let t = CallMedia.factory.audioTrack(with: source, trackId: "fidunio-voice")
        pc.add(t, streamIds: ["fidunio"])
        self.pc = pc
        self.track = t
        gatheringDone = false
    }

    private var answerConstraints: RTCMediaConstraints {
        RTCMediaConstraints(mandatoryConstraints: ["OfferToReceiveAudio": "true", "OfferToReceiveVideo": "false"], optionalConstraints: nil)
    }

    /// Caller: make the offer, wait until every connection route is known, and give the complete text.
    func makeOffer() async throws -> String {
        guard let pc = pc else { throw NSError(domain: "FidunioCall", code: 2) }
        let sdp: RTCSessionDescription = try await withCheckedThrowingContinuation { c in
            pc.offer(for: answerConstraints) { d, e in if let d = d { c.resume(returning: d) } else { c.resume(throwing: e ?? NSError(domain: "FidunioCall", code: 3)) } }
        }
        try await setLocal(sdp)
        await waitForRoutes()
        return pc.localDescription?.sdp ?? sdp.sdp
    }

    /// Callee: take the caller's offer, make the answer (complete text).
    func makeAnswer(offer: String) async throws -> String {
        guard let pc = pc else { throw NSError(domain: "FidunioCall", code: 2) }
        try await setRemote(RTCSessionDescription(type: .offer, sdp: offer))
        let sdp: RTCSessionDescription = try await withCheckedThrowingContinuation { c in
            pc.answer(for: answerConstraints) { d, e in if let d = d { c.resume(returning: d) } else { c.resume(throwing: e ?? NSError(domain: "FidunioCall", code: 4)) } }
        }
        try await setLocal(sdp)
        await waitForRoutes()
        return pc.localDescription?.sdp ?? sdp.sdp
    }

    /// Caller: the other phone's answer arrived.
    func takeAnswer(_ answer: String) async throws {
        try await setRemote(RTCSessionDescription(type: .answer, sdp: answer))
    }

    private func setLocal(_ d: RTCSessionDescription) async throws {
        guard let pc = pc else { return }
        try await withCheckedThrowingContinuation { (c: CheckedContinuation<Void, Error>) in
            pc.setLocalDescription(d) { e in if let e = e { c.resume(throwing: e) } else { c.resume() } }
        }
    }

    private func setRemote(_ d: RTCSessionDescription) async throws {
        guard let pc = pc else { return }
        try await withCheckedThrowingContinuation { (c: CheckedContinuation<Void, Error>) in
            pc.setRemoteDescription(d) { e in if let e = e { c.resume(throwing: e) } else { c.resume() } }
        }
    }

    /// Wait (at most 6 seconds) until all connection routes are known — no route trickling afterwards.
    private func waitForRoutes() async {
        if gatheringDone || pc?.iceGatheringState == .complete { return }
        await withTaskGroup(of: Void.self) { g in
            g.addTask { await withCheckedContinuation { c in DispatchQueue.main.async { if self.gatheringDone { c.resume() } else { self.gatherWaiters.append(c) } } } }
            g.addTask { try? await Task.sleep(nanoseconds: 6_000_000_000) }
            await g.next()
            g.cancelAll()
            await MainActor.run { self.releaseWaiters() }
        }
    }

    private func releaseWaiters() {
        let w = gatherWaiters
        gatherWaiters = []
        w.forEach { $0.resume() }
    }

    func setMuted(_ muted: Bool) { track?.isEnabled = !muted }

    func setSpeaker(_ on: Bool) {
        let s = RTCAudioSession.sharedInstance()
        s.lockForConfiguration()
        try? s.overrideOutputAudioPort(on ? .speaker : .none)
        s.unlockForConfiguration()
    }

    /// Sound counters (used by the simulator checks to prove sound really flows both ways).
    func counters() async -> [String: Int] {
        guard let pc = pc else { return [:] }
        return await withCheckedContinuation { c in
            pc.statistics { report in
                var inBytes = 0, outBytes = 0, inPackets = 0
                for s in report.statistics.values {
                    if s.type == "inbound-rtp" {
                        inBytes += (s.values["bytesReceived"] as? NSNumber)?.intValue ?? 0
                        inPackets += (s.values["packetsReceived"] as? NSNumber)?.intValue ?? 0
                    } else if s.type == "outbound-rtp" {
                        outBytes += (s.values["bytesSent"] as? NSNumber)?.intValue ?? 0
                    }
                }
                c.resume(returning: ["bytesReceived": inBytes, "bytesSent": outBytes, "packetsReceived": inPackets])
            }
        }
    }

    func close() {
        DispatchQueue.main.async { self.releaseWaiters() }
        track?.isEnabled = false
        pc?.close()
        pc = nil
        track = nil
    }

    // MARK: RTCPeerConnectionDelegate
    func peerConnection(_ peerConnection: RTCPeerConnection, didChange stateChanged: RTCSignalingState) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didAdd stream: RTCMediaStream) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didRemove stream: RTCMediaStream) {}
    func peerConnectionShouldNegotiate(_ peerConnection: RTCPeerConnection) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didChange newState: RTCIceConnectionState) {
        let s: String
        switch newState {
        case .checking, .new: s = "connecting"
        case .connected, .completed: s = "connected"
        case .failed: s = "failed"
        case .disconnected: s = "reconnecting"
        case .closed: s = "closed"
        default: s = "connecting"
        }
        DispatchQueue.main.async { self.onState?(s) }
    }
    func peerConnection(_ peerConnection: RTCPeerConnection, didChange newState: RTCIceGatheringState) {
        if newState == .complete { DispatchQueue.main.async { self.gatheringDone = true; self.releaseWaiters() } }
    }
    func peerConnection(_ peerConnection: RTCPeerConnection, didGenerate candidate: RTCIceCandidate) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didRemove candidates: [RTCIceCandidate]) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didOpen dataChannel: RTCDataChannel) {}
}
