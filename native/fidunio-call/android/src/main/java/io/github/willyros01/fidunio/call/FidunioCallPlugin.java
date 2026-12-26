package io.github.willyros01.fidunio.call;

import android.Manifest;
import android.app.NotificationManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bridge between FIDUNIO's shared screens (call-platform-adapter.js) and the call centre. Same methods as on iPhone. */
@CapacitorPlugin(name = "FidunioCall", permissions = { @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO }) })
public class FidunioCallPlugin extends Plugin implements CallCenter.Listener {
    private CallCenter center() { return CallCenter.get(getContext()); }

    @Override public void load() {
        CallService.channels(getContext());
        center().addListener(this);
    }

    @Override protected void handleOnDestroy() { center().removeListener(this); }

    @Override public void onEvent(String name, JSONObject data) {
        try { notifyListeners(name, JSObject.fromJSONObject(data), true); } catch (Exception ignored) {}
    }

    @PluginMethod public void getStatus(PluginCall call) {
        JSObject r = new JSObject();
        r.put("platform", "android");
        r.put("hasCallKey", CallCrypto.hasDeviceKey(getContext()));
        r.put("signedIn", center().signedIn());
        r.put("microphone", getPermissionState("microphone") == PermissionState.GRANTED);
        boolean fullScreen = true;
        if (Build.VERSION.SDK_INT >= 34) fullScreen = getContext().getSystemService(NotificationManager.class).canUseFullScreenIntent();
        r.put("fullScreenAlerts", fullScreen);
        try { r.put("call", JSObject.fromJSONObject(center().snapshot())); } catch (Exception ignored) {}
        call.resolve(r);
    }

    @PluginMethod public void configure(PluginCall call) {
        String projectId = call.getString("projectId"), apiKey = call.getString("apiKey"), uid = call.getString("uid"),
                installationId = call.getString("installationId"), refreshToken = call.getString("refreshToken");
        if (projectId == null || apiKey == null || uid == null || installationId == null || refreshToken == null || refreshToken.isEmpty()) {
            call.reject("Missing sign-in details for calls."); return;
        }
        try {
            JSONObject a = new JSONObject().put("projectId", projectId).put("apiKey", apiKey).put("uid", uid)
                    .put("installationId", installationId).put("refreshToken", refreshToken)
                    .put("emulatorHost", call.getString("emulatorHost", ""));
            if (!center().configure(a)) { call.reject("Calls could not be set up on this device."); return; }
            JSObject r = new JSObject();
            r.put("callKey", JSObject.fromJSONObject(center().deviceCallKey()));
            call.resolve(r);
        } catch (Exception e) { call.reject("Calls could not be set up on this device."); }
    }

    @PluginMethod public void signOut(PluginCall call) { center().signOut(); call.resolve(); }

    @PluginMethod public void requestMicrophone(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) { JSObject r = new JSObject(); r.put("granted", true); call.resolve(r); return; }
        requestPermissionForAlias("microphone", call, "micDone");
    }

    @PermissionCallback private void micDone(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", getPermissionState("microphone") == PermissionState.GRANTED);
        call.resolve(r);
    }

    /** Android 14+: opens the page where the person allows full-screen call alerts for FIDUNIO. */
    @PluginMethod public void openFullScreenSettings(PluginCall call) {
        try {
            Intent i = Build.VERSION.SDK_INT >= 34
                    ? new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getContext().getPackageName()))
                    : new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject("Settings could not be opened."); }
    }

    @PluginMethod public void startOutgoing(PluginCall call) {
        String callId = call.getString("callId"), peer = call.getString("peerName");
        if (callId == null || peer == null) { call.reject("Missing call details."); return; }
        JSArray ice = call.getArray("iceServers", new JSArray());
        center().startOutgoing(callId, peer, call.getString("conversationId", ""), ice, (sdp, err) -> {
            if (err != null) { call.reject(err); return; }
            JSObject r = new JSObject(); r.put("sdp", sdp); call.resolve(r);
        });
        try { getContext().startActivity(CallCenter.screenIntent(getContext())); } catch (Exception ignored) {}
    }

    @PluginMethod public void takeAnswer(PluginCall call) {
        center().takeAnswer(call.getString("callId", ""), call.getString("sdp", ""), (ok, err) -> { if (err != null) call.reject(err); else call.resolve(); });
    }

    @PluginMethod public void hangUp(PluginCall call) { center().hangUp(call.getString("callId", "")); call.resolve(); }
    @PluginMethod public void setMuted(PluginCall call) { center().setMuted(Boolean.TRUE.equals(call.getBoolean("muted", false))); call.resolve(); }
    @PluginMethod public void setSpeaker(PluginCall call) { center().setSpeaker(Boolean.TRUE.equals(call.getBoolean("on", false))); call.resolve(); }

    @PluginMethod public void counters(PluginCall call) {
        center().counters((json, err) -> { try { call.resolve(JSObject.fromJSONObject(new JSONObject(json))); } catch (Exception e) { call.resolve(); } });
    }

    /** Simulator checks only: the same path as a Firebase call message. */
    @PluginMethod public void testIncoming(PluginCall call) {
        center().incoming(call.getString("callId"), call.getString("callerName", "FIDUNIO"), call.getString("conversationId", ""));
        call.resolve();
    }

    /** Simulator checks only: Answer / Decline as if tapped on the call screen. */
    @PluginMethod public void testAnswer(PluginCall call) { center().answer(); call.resolve(); }
    @PluginMethod public void testDecline(PluginCall call) { center().decline(); call.resolve(); }
}
