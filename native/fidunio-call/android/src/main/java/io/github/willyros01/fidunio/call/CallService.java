package io.github.willyros01.fidunio.call;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;

/**
 * Keeps a FIDUNIO call alive with the screen off: rings (full-screen call alert over the lock screen) and then
 * holds the microphone during the call. Android shows its notification while it runs.
 */
public class CallService extends Service {
    static final String CH_RING = "fidunio-call-ring-v1";
    static final String CH_CALL = "fidunio-call-ongoing-v1";
    static final int ID = 4711;
    private static final String MODE = "mode";

    static void ring(Context c) { start(c, "ring"); }
    static void inCall(Context c) { start(c, "call"); }
    static void stop(Context c) { c.stopService(new Intent(c, CallService.class)); NotificationManagerHolder.cancel(c); }

    private static void start(Context c, String mode) {
        Intent i = new Intent(c, CallService.class).putExtra(MODE, mode);
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception e) {
            // Android refused to start it (rare background limit): still show the call alert so the person sees it.
            NotificationManagerHolder.show(c, build(c, mode));
        }
    }

    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel ring = new NotificationChannel(CH_RING, "Incoming calls", NotificationManager.IMPORTANCE_HIGH);
        ring.setDescription("FIDUNIO calls ring with the phone's ringtone");
        Uri tone = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        ring.setSound(tone, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        ring.enableVibration(true);
        ring.setVibrationPattern(new long[] { 0, 800, 800, 800, 800 });
        ring.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ring);
        NotificationChannel call = new NotificationChannel(CH_CALL, "Calls in progress", NotificationManager.IMPORTANCE_LOW);
        call.setDescription("Shown while a FIDUNIO call is on");
        nm.createNotificationChannel(call);
    }

    private static int flags() { return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0); }

    static Notification build(Context c, String mode) {
        channels(c);
        JSONObject s = CallCenter.get(c).snapshot();
        String name = s.optString("peerName", "FIDUNIO");
        PendingIntent screen = PendingIntent.getActivity(c, 1, CallCenter.screenIntent(c), flags());
        if ("ring".equals(mode)) {
            PendingIntent answer = PendingIntent.getActivity(c, 2, CallCenter.screenIntent(c).setAction(CallActivity.ACTION_ANSWER), flags());
            PendingIntent decline = PendingIntent.getService(c, 3, new Intent(c, CallService.class).putExtra(MODE, "decline"), flags());
            Notification n = new NotificationCompat.Builder(c, CH_RING)
                    .setSmallIcon(android.R.drawable.sym_call_incoming)
                    .setContentTitle(name)
                    .setContentText("FIDUNIO call")
                    .setCategory(NotificationCompat.CATEGORY_CALL)
                    .setPriority(NotificationCompat.PRIORITY_MAX)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setOngoing(true)
                    .setAutoCancel(false)
                    .setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))
                    .setFullScreenIntent(screen, true)
                    .setContentIntent(screen)
                    .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Decline", decline)
                    .addAction(android.R.drawable.sym_action_call, "Answer", answer)
                    .setTimeoutAfter(50000)
                    .build();
            n.flags |= Notification.FLAG_INSISTENT;   // keeps ringing until answered or ended
            return n;
        }
        PendingIntent hang = PendingIntent.getService(c, 4, new Intent(c, CallService.class).putExtra(MODE, "hangup"), flags());
        return new NotificationCompat.Builder(c, CH_CALL)
                .setSmallIcon(android.R.drawable.stat_sys_phone_call)
                .setContentTitle(name)
                .setContentText("FIDUNIO call")
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setOngoing(true)
                .setContentIntent(screen)
                .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Hang up", hang)
                .setUsesChronometer(true)
                .build();
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String mode = intent == null ? "call" : intent.getStringExtra(MODE);
        if ("decline".equals(mode)) { CallCenter.get(this).decline(); return START_NOT_STICKY; }
        if ("hangup".equals(mode)) { CallCenter.get(this).hangUp(null); return START_NOT_STICKY; }
        Notification n = build(this, mode);
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                int type = ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL;
                if ("call".equals(mode)) type |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
                startForeground(ID, n, type);
            } else startForeground(ID, n);
        } catch (Exception e) {
            // Microphone type refused (no permission yet): keep the call notification without it.
            try { if (Build.VERSION.SDK_INT >= 30) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL); else startForeground(ID, n); }
            catch (Exception ignored) { NotificationManagerHolder.show(this, n); }
        }
        if ("ring".equals(mode)) {
            try { startActivity(CallCenter.screenIntent(this)); } catch (Exception ignored) {}   // over the lock screen when allowed
        }
        return START_NOT_STICKY;
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    static final class NotificationManagerHolder {
        static void show(Context c, Notification n) { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(ID, n); }
        static void cancel(Context c) { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(ID); }
    }
}
