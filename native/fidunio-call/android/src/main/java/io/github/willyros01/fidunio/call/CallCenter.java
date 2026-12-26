package io.github.willyros01.fidunio.call;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import java.text.SimpleDateFormat;
import java.util.Locale;
import java.util.TimeZone;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.security.KeyPair;
import java.security.PublicKey;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * FIDUNIO call centre (Android). One call at a time; every step runs on ONE background worker, in order
 * (never two steps at once — FIDUNIO serialization rule).
 * Incoming (app closed or phone locked): high-priority Firebase message -> ringing service + full-screen call screen
 *   -> Answer -> read the encrypted offer for THIS device, decrypt with this device's call key, answer, store the
 *   encrypted answer and "answered" in ONE commit (first of the person's devices wins).
 * Outgoing: the shared app (unlocked) encrypts the offer; this part runs the calling engine and the call screen.
 */
public final class CallCenter {
    public interface Listener { void onEvent(String name, JSONObject data); }

    static final class Call {
        String callId, role, peerName, conversationId, state = "ringing", callerUid = "";
        boolean answered;
        long startedAt;
    }

    private static CallCenter instance;
    private final Context ctx;
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private final List<Listener> listeners = new ArrayList<>();
    private final List<Object[]> pending = new ArrayList<>();
    private Call call;
    private CallMedia media;
    private CallRest rest;
    private ScheduledFuture<?> poll;
    private boolean muted, speaker;

    private CallCenter(Context c) { ctx = c.getApplicationContext(); }

    public static synchronized CallCenter get(Context c) {
        if (instance == null) instance = new CallCenter(c);
        return instance;
    }

    // ---- events ----

    synchronized void addListener(Listener l) {
        listeners.add(l);
        for (Object[] p : pending) l.onEvent((String) p[0], (JSONObject) p[1]);
        pending.clear();
    }

    synchronized void removeListener(Listener l) { listeners.remove(l); }

    private synchronized void send(String name, JSONObject data) {
        if (listeners.isEmpty()) { pending.add(new Object[] { name, data }); if (pending.size() > 20) pending.remove(0); return; }
        for (Listener l : new ArrayList<>(listeners)) main.post(() -> l.onEvent(name, data));
    }

    private void stateEvent(String reason) {
        Call c = call;
        if (c == null) return;
        try {
            send("callState", new JSONObject().put("callId", c.callId).put("state", c.state).put("role", c.role)
                    .put("peerName", c.peerName).put("conversationId", c.conversationId).put("reason", reason));
        } catch (Exception ignored) {}
    }

    synchronized JSONObject snapshot() {
        JSONObject o = new JSONObject();
        try {
            if (call == null) return o.put("state", "idle");
            o.put("callId", call.callId).put("state", call.state).put("role", call.role).put("peerName", call.peerName)
                    .put("conversationId", call.conversationId).put("muted", muted).put("speaker", speaker).put("startedAt", call.startedAt);
        } catch (Exception ignored) {}
        return o;
    }

    // ---- sign-in for the call part ----

    boolean configure(JSONObject auth) {
        try {
            CallCrypto.putSecret(ctx, "auth", auth.toString().getBytes(StandardCharsets.UTF_8));
            synchronized (this) { rest = null; }
            return true;
        } catch (Exception e) { return false; }
    }

    void signOut() {
        CallCrypto.deleteSecret(ctx, "auth");
        CallCrypto.deleteDeviceKey(ctx);
        synchronized (this) { rest = null; }
    }

    boolean signedIn() { return CallCrypto.getSecret(ctx, "auth") != null; }

    private synchronized CallRest db() {
        if (rest != null) return rest;
        byte[] a = CallCrypto.getSecret(ctx, "auth");
        if (a == null) return null;
        try { rest = new CallRest(new JSONObject(new String(a, StandardCharsets.UTF_8))); } catch (Exception e) { return null; }
        return rest;
    }

    JSONObject deviceCallKey() throws Exception { return CallCrypto.publicJwk(CallCrypto.deviceKey(ctx).getPublic()); }

    // ---- incoming ----

    /** From the Firebase message (or the simulator checks). */
    public void incoming(String callId, String callerName, String conversationId) {
        worker.execute(() -> {
            if (callId == null || !callId.matches("^[A-Za-z0-9_-]{1,128}$")) return;
            synchronized (this) {
                if (call != null) return;            // already on a call: the server tells the caller "busy"
                if (db() == null) return;            // signed out on this device: never ring
                Call c = new Call();
                c.callId = callId; c.role = "callee"; c.peerName = callerName == null ? "FIDUNIO" : callerName;
                c.conversationId = conversationId == null ? "" : conversationId;
                call = c;
            }
            CallService.ring(ctx);
            stateEvent("");
            startPolling();
        });
    }

    /** The caller hung up while it rang (Firebase "call-cancel"). */
    public void cancelled(String callId, String reason) {
        worker.execute(() -> {
            Call c = call;
            if (c != null && c.callId.equals(callId) && !c.answered) finish(reason == null || reason.isEmpty() ? "cancelled" : reason, false);
        });
    }

    private void startPolling() {
        if (poll != null) poll.cancel(false);
        poll = worker.scheduleWithFixedDelay(this::checkCall, 0, 2, TimeUnit.SECONDS);
    }

    private void checkCall() {
        Call c = call;
        CallRest r = db();
        if (c == null) return;
        if (r == null) { finish("not-signed-in", false); return; }
        try {
            JSONObject doc = r.get("calls/" + c.callId);
            if (doc == null || call != c) return;
            String state = doc.optString("state");
            JSONObject parts = doc.optJSONObject("parts");
            c.callerUid = doc.optString("callerUid");
            if ("ended".equals(state)) finish(doc.optString("endReason", "hangup"), false);
            else if ("active".equals(state) && "callee".equals(c.role) && !c.answered && parts != null && "joined".equals(parts.optString(r.uid))) finish("answered-elsewhere", false);
            else if ("ringing".equals(state) && "ringing".equals(c.state)) {
                String created = doc.optString("createdAt");
                if (!created.isEmpty() && System.currentTimeMillis() - parseTime(created) > 47000) finish("missed", "caller".equals(c.role));
            }
        } catch (Exception ignored) {}
    }

    /** Database time like 2026-12-26T23:01:02.123456Z (the fraction is ignored). 0 if unreadable. */
    static long parseTime(String s) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            f.setTimeZone(TimeZone.getTimeZone("UTC"));
            return f.parse(s.length() >= 19 ? s.substring(0, 19) : s).getTime();
        } catch (Exception e) { return System.currentTimeMillis(); }
    }

    /** Answer tapped (call screen or notification). Works on a locked phone. */
    public void answer() {
        worker.execute(() -> {
            Call c = call;
            CallRest r = db();
            if (c == null || !"callee".equals(c.role) || c.answered) return;
            c.answered = true;
            c.state = "connecting";
            stateEvent("");
            CallService.inCall(ctx);
            if (r == null) { finish("not-signed-in", false); return; }
            try {
                JSONObject doc = r.get("calls/" + c.callId);
                if (doc == null || !"ringing".equals(doc.optString("state"))) { finish("ended", false); return; }
                String callerUid = doc.optString("callerUid");
                String device = r.installationId;
                JSONObject offerDoc = r.get("calls/" + c.callId + "/sig/offer-" + device);
                JSONObject pub = r.get("e2eePublicKeys/" + callerUid);
                if (offerDoc == null || pub == null) throw new IllegalStateException("No call setup for this device.");
                JSONObject jwk = pub.has("publicJwk") ? pub.getJSONObject("publicJwk") : pub.getJSONObject("jwk");
                KeyPair mine = CallCrypto.deviceKey(ctx);
                PublicKey callerKey = CallCrypto.publicFromJwk(jwk);
                byte[] offerInfo = CallCrypto.info("offer", c.callId, device);
                String offer = new String(CallCrypto.open(offerDoc.getJSONObject("env"), CallCrypto.key(mine.getPrivate(), callerKey, offerInfo), offerInfo), StandardCharsets.UTF_8);
                JSONArray relay = new JSONArray();
                try { JSONObject res = r.callable("callIceServersV1", new JSONObject().put("callId", c.callId)); if (res != null && res.has("iceServers")) relay = res.getJSONArray("iceServers"); } catch (Exception ignored) {}
                CallMedia m = new CallMedia(ctx);
                m.listener = this::mediaState;
                m.open(relay);
                media = m;
                String answerSdp = m.makeAnswer(offer);
                byte[] answerInfo = CallCrypto.info("answer", c.callId, device);
                JSONObject sealed = CallCrypto.seal(answerSdp.getBytes(StandardCharsets.UTF_8), CallCrypto.key(mine.getPrivate(), callerKey, answerInfo), answerInfo);
                sealed.put("device", device);
                Map<String, Object> upd = new HashMap<>();
                upd.put("state", "active");
                upd.put("parts." + r.uid, "joined");
                JSONArray writes = new JSONArray();
                writes.put(r.createWrite("calls/" + c.callId + "/sig/answer-" + device,
                        new JSONObject().put("fromUid", r.uid).put("toUid", callerUid).put("kind", "answer").put("env", sealed), Arrays.asList("createdAt")));
                writes.put(r.updateWrite("calls/" + c.callId, upd, Arrays.asList("answeredAt")));
                r.commit(writes);   // one commit: if another of my devices answered first, the rules refuse it all
            } catch (Exception e) {
                try {
                    JSONObject latest = r.get("calls/" + c.callId);
                    if (latest != null && "active".equals(latest.optString("state"))) { finish("answered-elsewhere", false); return; }
                } catch (Exception ignored) {}
                finish("failed", true);
            }
        });
    }

    /** Decline tapped. */
    public void decline() { worker.execute(() -> { Call c = call; if (c != null && "callee".equals(c.role) && !c.answered) finish("declined", true); }); }

    private void mediaState(String s) {
        worker.execute(() -> {
            Call c = call;
            if (c == null) return;
            if ("connected".equals(s) && !"active".equals(c.state)) {
                c.state = "active";
                c.startedAt = System.currentTimeMillis();
                stateEvent("");
            } else if ("failed".equals(s)) finish("failed", true);
        });
    }

    // ---- outgoing (shared app open and unlocked) ----

    interface Result { void done(String value, String error); }

    void startOutgoing(String callId, String peerName, String conversationId, JSONArray ice, Result result) {
        worker.execute(() -> {
            synchronized (this) {
                if (call != null) { result.done(null, "Another call is in progress."); return; }
                Call c = new Call();
                c.callId = callId; c.role = "caller"; c.peerName = peerName; c.conversationId = conversationId;
                call = c;
            }
            try {
                CallService.inCall(ctx);
                CallMedia m = new CallMedia(ctx);
                m.listener = this::mediaState;
                m.open(ice);
                media = m;
                stateEvent("");
                startPolling();
                result.done(m.makeOffer(), null);
            } catch (Exception e) {
                finish("failed", true);
                result.done(null, e.getMessage() == null ? "The call could not start." : e.getMessage());
            }
        });
    }

    void takeAnswer(String callId, String sdp, Result result) {
        worker.execute(() -> {
            Call c = call;
            if (c == null || !c.callId.equals(callId) || media == null) { result.done(null, "This call has ended."); return; }
            try {
                if ("ringing".equals(c.state)) { c.state = "connecting"; stateEvent(""); }
                media.takeAnswer(sdp);
                result.done("ok", null);
            } catch (Exception e) { result.done(null, e.getMessage()); }
        });
    }

    // ---- ending ----

    /** Hang up from the shared app or the call screen. */
    public void hangUp(String callId) {
        worker.execute(() -> {
            Call c = call;
            if (c == null || (callId != null && !callId.isEmpty() && !c.callId.equals(callId))) return;
            if ("callee".equals(c.role) && !c.answered) finish("declined", true);
            else finish("caller".equals(c.role) && "ringing".equals(c.state) ? "cancelled" : "hangup", true);
        });
    }

    private void finish(String why, boolean update) {
        Call c;
        synchronized (this) { c = call; call = null; }
        if (c == null) return;
        if (poll != null) { poll.cancel(false); poll = null; }
        if (media != null) { media.close(); media = null; }
        muted = false; speaker = false;
        CallService.stop(ctx);
        try {
            send("callState", new JSONObject().put("callId", c.callId).put("state", "ended").put("role", c.role)
                    .put("peerName", c.peerName).put("conversationId", c.conversationId).put("reason", why));
        } catch (Exception ignored) {}
        CallRest r = db();
        if (!update || r == null) return;
        String endReason = Arrays.asList("declined", "cancelled", "missed", "failed").contains(why) ? why : "hangup";
        try {
            Map<String, Object> upd = new HashMap<>();
            upd.put("state", "ended");
            upd.put("endReason", endReason);
            upd.put("parts." + r.uid, "declined".equals(why) ? "declined" : "left");
            r.commit(new JSONArray().put(r.updateWrite("calls/" + c.callId, upd, Arrays.asList("endedAt"))));
        } catch (Exception ignored) {}
    }

    void setMuted(boolean m) { worker.execute(() -> { muted = m; if (media != null) media.setMuted(m); try { send("muted", new JSONObject().put("muted", m)); } catch (Exception ignored) {} }); }
    void setSpeaker(boolean on) { worker.execute(() -> { speaker = on; if (media != null) media.setSpeaker(on); }); }
    boolean isMuted() { return muted; }
    boolean isSpeaker() { return speaker; }

    void counters(Result r) { worker.execute(() -> r.done(media == null ? "{}" : media.counters().toString(), null)); }

    /** Bring up the full-screen call screen (incoming or in a call). */
    static Intent screenIntent(Context c) {
        Intent i = new Intent(c, CallActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return i;
    }
}
