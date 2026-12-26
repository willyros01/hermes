package io.github.willyros01.fidunio.call;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.*;
import java.security.spec.*;
import org.json.JSONObject;
/* Android call-key code vs the shared app (call-crypto.js): the same bytes both ways. Desktop test only. */
public class CryptoInterop {
    public static void main(String[] a) throws Exception {
        Path dir = Paths.get(a[1]);
        if (a[0].equals("keygen")) {
            KeyPairGenerator g = KeyPairGenerator.getInstance("EC"); g.initialize(new ECGenParameterSpec("secp256r1"));
            KeyPair kp = g.generateKeyPair();
            Files.writeString(dir.resolve("device.json"), new JSONObject().put("jwk", CallCrypto.publicJwk(kp.getPublic()))
                .put("pkcs8", CallCrypto.b64url(kp.getPrivate().getEncoded())).toString());
            System.out.println("PASS: Android made a device call key");
        } else {
            JSONObject dev = new JSONObject(Files.readString(dir.resolve("device.json")));
            JSONObject off = new JSONObject(Files.readString(dir.resolve("offer.json")));
            PrivateKey mine = KeyFactory.getInstance("EC").generatePrivate(new PKCS8EncodedKeySpec(CallCrypto.unb64url(dev.getString("pkcs8"))));
            PublicKey caller = CallCrypto.publicFromJwk(off.getJSONObject("accountJwk"));
            byte[] i = CallCrypto.info("offer", off.getString("callId"), off.getString("deviceId"));
            String sdp = new String(CallCrypto.open(off.getJSONObject("env"), CallCrypto.key(mine, caller, i), i), StandardCharsets.UTF_8);
            if (!sdp.equals(off.getString("expect"))) throw new AssertionError("offer text differs");
            boolean refused = false;
            try { byte[] w = CallCrypto.info("offer", "other-call", off.getString("deviceId")); CallCrypto.open(off.getJSONObject("env"), CallCrypto.key(mine, caller, w), w); } catch (Exception e) { refused = true; }
            if (!refused) throw new AssertionError("an offer for another call was accepted");
            byte[] ai = CallCrypto.info("answer", off.getString("callId"), off.getString("deviceId"));
            JSONObject env = CallCrypto.seal(("ANSWER:" + sdp).getBytes(StandardCharsets.UTF_8), CallCrypto.key(mine, caller, ai), ai);
            Files.writeString(dir.resolve("answer.json"), new JSONObject().put("env", env).toString());
            System.out.println("PASS: Android opened the shared app's encrypted offer and sealed the answer");
        }
    }
}
