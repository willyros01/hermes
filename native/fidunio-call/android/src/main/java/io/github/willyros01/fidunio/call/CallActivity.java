package io.github.willyros01.fidunio.call;

import android.Manifest;
import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;

/**
 * FIDUNIO's own call screen on Android: shows over the lock screen, big and simple.
 * Ringing: name, "FIDUNIO call", Decline / Answer. In a call: name, time, Mute, Speaker, Hang up.
 * It never shows messages; FIDUNIO's PIN still protects everything else.
 */
public class CallActivity extends Activity implements CallCenter.Listener {
    static final String ACTION_ANSWER = "io.github.willyros01.fidunio.call.ANSWER";
    private static final int MIC = 61;
    private TextView name, status;
    private LinearLayout ringRow, callRow;
    private Button mute, speaker;
    private final Handler tick = new Handler(Looper.getMainLooper());
    private boolean answerAfterPermission;

    private Button button(String label, int color) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(22);
        b.setTextColor(Color.WHITE);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(color);
        bg.setCornerRadius(48);
        b.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 180, 1f);
        lp.setMargins(24, 0, 24, 0);
        b.setLayoutParams(lp);
        return b;
    }

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackgroundColor(Color.rgb(16, 24, 40));
        root.setPadding(32, 200, 32, 120);
        name = new TextView(this);
        name.setTextColor(Color.WHITE);
        name.setTextSize(36);
        name.setTypeface(Typeface.DEFAULT_BOLD);
        name.setGravity(Gravity.CENTER);
        status = new TextView(this);
        status.setTextColor(Color.rgb(200, 210, 225));
        status.setTextSize(24);
        status.setGravity(Gravity.CENTER);
        status.setPadding(0, 24, 0, 0);
        View spacer = new View(this);
        spacer.setLayoutParams(new LinearLayout.LayoutParams(1, 0, 1f));
        ringRow = new LinearLayout(this);
        Button decline = button("Decline", Color.rgb(200, 40, 40));
        Button answer = button("Answer", Color.rgb(30, 150, 70));
        decline.setContentDescription("Decline the call");
        answer.setContentDescription("Answer the call");
        ringRow.addView(decline);
        ringRow.addView(answer);
        callRow = new LinearLayout(this);
        callRow.setOrientation(LinearLayout.VERTICAL);
        LinearLayout top = new LinearLayout(this);
        mute = button("Mute", Color.rgb(60, 70, 90));
        speaker = button("Speaker", Color.rgb(60, 70, 90));
        top.addView(mute);
        top.addView(speaker);
        LinearLayout bottom = new LinearLayout(this);
        bottom.setPadding(0, 48, 0, 0);
        Button hang = button("Hang up", Color.rgb(200, 40, 40));
        bottom.addView(hang);
        callRow.addView(top);
        callRow.addView(bottom);
        root.addView(name);
        root.addView(status);
        root.addView(spacer);
        root.addView(ringRow);
        root.addView(callRow);
        setContentView(root);
        CallCenter cc = CallCenter.get(this);
        decline.setOnClickListener(v -> cc.decline());
        answer.setOnClickListener(v -> answerNow());
        hang.setOnClickListener(v -> cc.hangUp(null));
        mute.setOnClickListener(v -> { cc.setMuted(!cc.isMuted()); refreshToggles(!cc.isMuted(), cc.isSpeaker()); });
        speaker.setOnClickListener(v -> { cc.setSpeaker(!cc.isSpeaker()); refreshToggles(cc.isMuted(), !cc.isSpeaker()); });
        cc.addListener(this);
        if (ACTION_ANSWER.equals(getIntent().getAction())) answerNow();
        render(cc.snapshot());
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (ACTION_ANSWER.equals(intent.getAction())) answerNow();
    }

    private void answerNow() {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            answerAfterPermission = true;
            requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, MIC);
            return;
        }
        CallCenter.get(this).answer();
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        super.onRequestPermissionsResult(code, p, r);
        if (code == MIC && answerAfterPermission) {
            answerAfterPermission = false;
            if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) CallCenter.get(this).answer();
            else status.setText("FIDUNIO needs the microphone to answer.");
        }
    }

    private void refreshToggles(boolean m, boolean sp) {
        mute.setText(m ? "Unmute" : "Mute");
        speaker.setText(sp ? "Earpiece" : "Speaker");
    }

    private void render(JSONObject s) {
        String state = s.optString("state", "idle");
        if ("idle".equals(state) || "ended".equals(state)) { finishCall(s.optString("reason")); return; }
        name.setText(s.optString("peerName", "FIDUNIO"));
        boolean ringingIn = "ringing".equals(state) && "callee".equals(s.optString("role"));
        ringRow.setVisibility(ringingIn ? View.VISIBLE : View.GONE);
        callRow.setVisibility(ringingIn ? View.GONE : View.VISIBLE);
        if (ringingIn) status.setText("FIDUNIO call");
        else if ("ringing".equals(state)) status.setText("Calling…");
        else if ("connecting".equals(state)) status.setText("Connecting…");
        else { long t0 = s.optLong("startedAt", System.currentTimeMillis()); startTimer(t0); }
        refreshToggles(s.optBoolean("muted"), s.optBoolean("speaker"));
    }

    private void startTimer(long t0) {
        tick.removeCallbacksAndMessages(null);
        tick.post(new Runnable() {
            public void run() {
                long sec = Math.max(0, (System.currentTimeMillis() - t0) / 1000);
                status.setText(String.format(java.util.Locale.US, "%d:%02d", sec / 60, sec % 60));
                tick.postDelayed(this, 1000);
            }
        });
    }

    private void finishCall(String reason) {
        tick.removeCallbacksAndMessages(null);
        String msg = "Call ended";
        if ("answered-elsewhere".equals(reason)) msg = "Answered on another device";
        else if ("declined".equals(reason)) msg = "Call declined";
        else if ("missed".equals(reason)) msg = "No answer";
        else if ("failed".equals(reason)) msg = "The call could not connect";
        if (status != null) { status.setText(msg); ringRow.setVisibility(View.GONE); callRow.setVisibility(View.GONE); }
        tick.postDelayed(this::finish, 1500);
    }

    @Override public void onEvent(String event, JSONObject data) {
        if ("callState".equals(event)) {
            JSONObject s = CallCenter.get(this).snapshot();
            if ("ended".equals(data.optString("state"))) finishCall(data.optString("reason")); else render(s);
        }
    }

    @Override protected void onDestroy() {
        CallCenter.get(this).removeListener(this);
        tick.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
