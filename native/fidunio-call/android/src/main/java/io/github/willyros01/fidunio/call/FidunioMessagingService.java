package io.github.willyros01.fidunio.call;

import androidx.annotation.NonNull;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import io.capawesome.capacitorjs.plugins.firebase.messaging.FirebaseMessagingPlugin;
import java.util.Map;

/**
 * FIDUNIO's one door for Firebase messages on Android: call messages ring the call screen here, even with the
 * app closed; every other message goes on to the existing notification handling unchanged.
 * (The Android build replaces the Firebase plugin's own service with this one.)
 */
public class FidunioMessagingService extends FirebaseMessagingService {
    @Override public void onNewToken(@NonNull String token) {
        super.onNewToken(token);
        FirebaseMessagingPlugin.onNewToken(token);
    }

    @Override public void onMessageReceived(@NonNull RemoteMessage message) {
        Map<String, String> d = message.getData();
        String type = d == null ? null : d.get("type");
        if ("call-invite".equals(type)) {
            CallCenter.get(this).incoming(d.get("callId"), d.get("callerName"), d.get("conversationId"));
            return;
        }
        if ("call-cancel".equals(type)) {
            CallCenter.get(this).cancelled(d.get("callId"), d.get("reason"));
            return;
        }
        super.onMessageReceived(message);
        FirebaseMessagingPlugin.onMessageReceived(message);
    }
}
