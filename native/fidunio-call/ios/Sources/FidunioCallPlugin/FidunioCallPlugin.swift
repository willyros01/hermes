import Foundation
import AVFoundation
import Capacitor

/// Bridge between FIDUNIO's shared screens (call-platform-adapter.js) and the call centre.
/// Same method names and answers on Android (FidunioCallPlugin.java).
@objc(FidunioCallPlugin)
public class FidunioCallPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FidunioCallPlugin"
    public let jsName = "FidunioCall"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "configure", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signOut", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestMicrophone", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startOutgoing", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeAnswer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hangUp", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setMuted", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSpeaker", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "counters", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "testIncoming", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "testAnswer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "testDecline", returnType: CAPPluginReturnPromise)
    ]

    private var center: FidunioCallCenter { FidunioCallCenter.shared }

    override public func load() {
        center.start()
        center.emit = { [weak self] name, data in self?.notifyListeners(name, data: data, retainUntilConsumed: true) }
        center.flushEvents()
    }

    @objc func getStatus(_ call: CAPPluginCall) {
        call.resolve(["platform": "ios", "voipToken": center.voipToken, "hasCallKey": CallCrypto.hasDeviceKey(),
                      "signedIn": CallStore.loadAuth() != nil, "call": center.snapshot(), "trace": center.traceLines])
    }

    /// Saved at every unlock: lets the call part answer while the screens are closed. Returns this device's call key (public half).
    @objc func configure(_ call: CAPPluginCall) {
        guard let projectId = call.getString("projectId"), let apiKey = call.getString("apiKey"),
              let uid = call.getString("uid"), let installationId = call.getString("installationId"),
              let refreshToken = call.getString("refreshToken"), !refreshToken.isEmpty else {
            call.reject("Missing sign-in details for calls."); return
        }
        let ok = center.configure(CallStore.Auth(projectId: projectId, apiKey: apiKey, uid: uid, installationId: installationId, refreshToken: refreshToken, emulatorHost: call.getString("emulatorHost")))
        guard ok else { call.reject("Calls could not be set up on this device."); return }
        do { call.resolve(["callKey": try center.deviceCallKey(), "voipToken": center.voipToken]) }
        catch { call.reject("Calls could not be set up on this device.") }
    }

    @objc func signOut(_ call: CAPPluginCall) {
        center.signOut()
        call.resolve(["ok": true])
    }

    @objc func requestMicrophone(_ call: CAPPluginCall) {
        AVAudioSession.sharedInstance().requestRecordPermission { granted in call.resolve(["granted": granted]) }
    }

    @objc func startOutgoing(_ call: CAPPluginCall) {
        guard let callId = call.getString("callId"), let peerName = call.getString("peerName") else { call.reject("Missing call details."); return }
        let conv = call.getString("conversationId") ?? ""
        let ice = (call.getArray("iceServers") as? [[String: Any]]) ?? []
        Task { @MainActor in
            do { call.resolve(["sdp": try await self.center.startOutgoing(callId: callId, peerName: peerName, conversationId: conv, iceServers: ice)]) }
            catch { call.reject(error.localizedDescription) }
        }
    }

    @objc func takeAnswer(_ call: CAPPluginCall) {
        guard let callId = call.getString("callId"), let sdp = call.getString("sdp") else { call.reject("Missing answer."); return }
        Task { @MainActor in
            do { try await self.center.takeAnswer(callId: callId, sdp: sdp); call.resolve(["ok": true]) }
            catch { call.reject(error.localizedDescription) }
        }
    }

    @objc func hangUp(_ call: CAPPluginCall) {
        center.hangUp(callId: call.getString("callId") ?? "")
        call.resolve(["ok": true])
    }

    @objc func setMuted(_ call: CAPPluginCall) { center.setMuted(call.getBool("muted") ?? false); call.resolve(["ok": true]) }
    @objc func setSpeaker(_ call: CAPPluginCall) { center.setSpeaker(call.getBool("on") ?? false); call.resolve(["ok": true]) }

    @objc func counters(_ call: CAPPluginCall) {
        Task { @MainActor in call.resolve(await self.center.counters()) }
    }

    /// Simulator checks only: the same path as an Apple call wake-up (Apple wake-ups cannot reach a simulator).
    @objc func testIncoming(_ call: CAPPluginCall) {
        center.incoming(callId: call.getString("callId") ?? "", callerName: call.getString("callerName") ?? "FIDUNIO",
                        conversationId: call.getString("conversationId") ?? "", testWithoutCallScreen: true) { call.resolve(["ok": true]) }
    }

    @objc func testAnswer(_ call: CAPPluginCall) { center.testAnswer(); call.resolve(["ok": true]) }
    @objc func testDecline(_ call: CAPPluginCall) { center.testDecline(); call.resolve(["ok": true]) }
}
