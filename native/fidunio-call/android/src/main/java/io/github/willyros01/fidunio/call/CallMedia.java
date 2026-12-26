package io.github.willyros01.fidunio.call;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONArray;
import org.json.JSONObject;
import org.webrtc.AudioSource;
import org.webrtc.AudioTrack;
import org.webrtc.DataChannel;
import org.webrtc.IceCandidate;
import org.webrtc.MediaConstraints;
import org.webrtc.MediaStream;
import org.webrtc.PeerConnection;
import org.webrtc.PeerConnectionFactory;
import org.webrtc.RTCStats;
import org.webrtc.RtpReceiver;
import org.webrtc.SdpObserver;
import org.webrtc.SessionDescription;
import org.webrtc.audio.JavaAudioDeviceModule;

/**
 * The calling engine (Google's WebRTC, built into the app): one voice connection, phone to phone.
 * Sound is encrypted phone to phone by the engine itself. Blocking methods: call from a background thread.
 */
final class CallMedia implements PeerConnection.Observer {
    interface StateListener { void onState(String s); }

    private static PeerConnectionFactory factory;
    private final Context ctx;
    private PeerConnection pc;
    private AudioTrack track;
    private AudioSource source;
    private final CountDownLatch gathered = new CountDownLatch(1);
    StateListener listener;

    CallMedia(Context c) { ctx = c.getApplicationContext(); }

    private static synchronized PeerConnectionFactory factory(Context c) {
        if (factory == null) {
            PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(c).createInitializationOptions());
            JavaAudioDeviceModule adm = JavaAudioDeviceModule.builder(c)
                    .setUseHardwareAcousticEchoCanceler(true)
                    .setUseHardwareNoiseSuppressor(true)
                    .createAudioDeviceModule();
            factory = PeerConnectionFactory.builder().setAudioDeviceModule(adm).createPeerConnectionFactory();
        }
        return factory;
    }

    void open(JSONArray iceServers) throws Exception {
        List<PeerConnection.IceServer> list = new ArrayList<>();
        for (int i = 0; iceServers != null && i < iceServers.length(); i++) {
            JSONObject s = iceServers.getJSONObject(i);
            List<String> urls = new ArrayList<>();
            Object u = s.opt("urls");
            if (u instanceof JSONArray) for (int k = 0; k < ((JSONArray) u).length(); k++) urls.add(((JSONArray) u).getString(k));
            else if (u instanceof String) urls.add((String) u);
            if (urls.isEmpty()) continue;
            PeerConnection.IceServer.Builder b = PeerConnection.IceServer.builder(urls);
            if (s.has("username")) b.setUsername(s.getString("username"));
            if (s.has("credential")) b.setPassword(s.getString("credential"));
            list.add(b.createIceServer());
        }
        if (list.isEmpty()) list.add(PeerConnection.IceServer.builder("stun:stun.cloudflare.com:3478").createIceServer());
        PeerConnection.RTCConfiguration cfg = new PeerConnection.RTCConfiguration(list);
        cfg.sdpSemantics = PeerConnection.SdpSemantics.UNIFIED_PLAN;
        cfg.continualGatheringPolicy = PeerConnection.ContinualGatheringPolicy.GATHER_ONCE;
        cfg.bundlePolicy = PeerConnection.BundlePolicy.MAXBUNDLE;
        cfg.rtcpMuxPolicy = PeerConnection.RtcpMuxPolicy.REQUIRE;
        PeerConnectionFactory f = factory(ctx);
        pc = f.createPeerConnection(cfg, this);
        if (pc == null) throw new IllegalStateException("The calling engine could not start.");
        source = f.createAudioSource(new MediaConstraints());
        track = f.createAudioTrack("fidunio-voice", source);
        pc.addTrack(track, Collections.singletonList("fidunio"));
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        am.setMode(AudioManager.MODE_IN_COMMUNICATION);
    }

    private MediaConstraints audioOnly() {
        MediaConstraints m = new MediaConstraints();
        m.mandatory.add(new MediaConstraints.KeyValuePair("OfferToReceiveAudio", "true"));
        m.mandatory.add(new MediaConstraints.KeyValuePair("OfferToReceiveVideo", "false"));
        return m;
    }

    private SessionDescription await(boolean offer) throws Exception {
        CountDownLatch l = new CountDownLatch(1);
        AtomicReference<SessionDescription> out = new AtomicReference<>();
        AtomicReference<String> err = new AtomicReference<>();
        SdpObserver o = new SdpObserver() {
            public void onCreateSuccess(SessionDescription d) { out.set(d); l.countDown(); }
            public void onSetSuccess() {}
            public void onCreateFailure(String e) { err.set(e); l.countDown(); }
            public void onSetFailure(String e) {}
        };
        if (offer) pc.createOffer(o, audioOnly()); else pc.createAnswer(o, audioOnly());
        if (!l.await(10, TimeUnit.SECONDS) || out.get() == null) throw new IllegalStateException("Call setup failed: " + err.get());
        return out.get();
    }

    private void set(boolean local, SessionDescription d) throws Exception {
        CountDownLatch l = new CountDownLatch(1);
        AtomicReference<String> err = new AtomicReference<>();
        SdpObserver o = new SdpObserver() {
            public void onCreateSuccess(SessionDescription x) {}
            public void onSetSuccess() { l.countDown(); }
            public void onCreateFailure(String e) {}
            public void onSetFailure(String e) { err.set(e); l.countDown(); }
        };
        if (local) pc.setLocalDescription(o, d); else pc.setRemoteDescription(o, d);
        if (!l.await(10, TimeUnit.SECONDS) || err.get() != null) throw new IllegalStateException("Call setup failed: " + err.get());
    }

    /** Wait (at most 6 s) until all connection routes are known; no trickling afterwards. */
    private String complete(SessionDescription fallback) throws InterruptedException {
        gathered.await(6, TimeUnit.SECONDS);
        SessionDescription d = pc.getLocalDescription();
        return d != null ? d.description : fallback.description;
    }

    String makeOffer() throws Exception {
        SessionDescription d = await(true);
        set(true, d);
        return complete(d);
    }

    String makeAnswer(String offer) throws Exception {
        set(false, new SessionDescription(SessionDescription.Type.OFFER, offer));
        SessionDescription d = await(false);
        set(true, d);
        return complete(d);
    }

    void takeAnswer(String answer) throws Exception {
        set(false, new SessionDescription(SessionDescription.Type.ANSWER, answer));
    }

    void setMuted(boolean muted) { if (track != null) track.setEnabled(!muted); }

    void setSpeaker(boolean on) {
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (Build.VERSION.SDK_INT >= 31) {
            if (!on) { am.clearCommunicationDevice(); return; }
            for (AudioDeviceInfo d : am.getAvailableCommunicationDevices()) {
                if (d.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) { am.setCommunicationDevice(d); return; }
            }
        } else {
            am.setSpeakerphoneOn(on);
        }
    }

    /** Sound counters (the simulator checks use them to prove sound flows both ways). */
    JSONObject counters() {
        JSONObject out = new JSONObject();
        if (pc == null) return out;
        CountDownLatch l = new CountDownLatch(1);
        long[] v = new long[3];
        pc.getStats(report -> {
            for (RTCStats s : report.getStatsMap().values()) {
                if ("inbound-rtp".equals(s.getType())) {
                    v[0] += num(s.getMembers().get("bytesReceived"));
                    v[2] += num(s.getMembers().get("packetsReceived"));
                } else if ("outbound-rtp".equals(s.getType())) {
                    v[1] += num(s.getMembers().get("bytesSent"));
                }
            }
            l.countDown();
        });
        try { l.await(3, TimeUnit.SECONDS); out.put("bytesReceived", v[0]).put("bytesSent", v[1]).put("packetsReceived", v[2]); } catch (Exception ignored) {}
        return out;
    }

    private static long num(Object o) {
        if (o instanceof BigInteger) return ((BigInteger) o).longValue();
        if (o instanceof Number) return ((Number) o).longValue();
        return 0;
    }

    void close() {
        gathered.countDown();
        try { if (track != null) track.setEnabled(false); } catch (Exception ignored) {}
        try { if (pc != null) pc.dispose(); } catch (Exception ignored) {}
        try { if (source != null) source.dispose(); } catch (Exception ignored) {}
        pc = null; track = null; source = null;
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        am.setMode(AudioManager.MODE_NORMAL);
        if (Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice(); else am.setSpeakerphoneOn(false);
    }

    // ---- PeerConnection.Observer ----
    @Override public void onSignalingChange(PeerConnection.SignalingState s) {}
    @Override public void onIceConnectionChange(PeerConnection.IceConnectionState s) {
        String v;
        switch (s) {
            case CONNECTED: case COMPLETED: v = "connected"; break;
            case FAILED: v = "failed"; break;
            case DISCONNECTED: v = "reconnecting"; break;
            case CLOSED: v = "closed"; break;
            default: v = "connecting";
        }
        if (listener != null) listener.onState(v);
    }
    @Override public void onIceConnectionReceivingChange(boolean b) {}
    @Override public void onIceGatheringChange(PeerConnection.IceGatheringState s) { if (s == PeerConnection.IceGatheringState.COMPLETE) gathered.countDown(); }
    @Override public void onIceCandidate(IceCandidate c) {}
    @Override public void onIceCandidatesRemoved(IceCandidate[] c) {}
    @Override public void onAddStream(MediaStream m) {}
    @Override public void onRemoveStream(MediaStream m) {}
    @Override public void onDataChannel(DataChannel d) {}
    @Override public void onRenegotiationNeeded() {}
    @Override public void onAddTrack(RtpReceiver r, MediaStream[] m) {}
}
