package io.github.willyros01.fidunio.call;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPublicKeySpec;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.KeyGenerator;
import javax.crypto.Mac;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.json.JSONObject;

/**
 * End-to-end encryption of call setup details. Must match call-crypto.js and CallCrypto.swift byte for byte:
 *   key  = HKDF-SHA256(ECDH-P256 shared x, salt "fidunio-call-v1", info "label|callId|deviceId", 32 bytes)
 *   seal = AES-256-GCM, 12-byte iv, additional data = info; envelope {v:1, iv, ct} (base64url, ct includes the tag)
 * This device's call key is kept on this device only: its secret half is stored encrypted by a key that lives
 * in the Android Keystore (cannot be copied off the phone). Deleted at sign-out.
 */
final class CallCrypto {
    private static final String PREFS = "fidunio_call";
    private static final String WRAP_ALIAS = "fidunio-call-wrap-v1";
    static final byte[] SALT = "fidunio-call-v1".getBytes(StandardCharsets.UTF_8);

    private CallCrypto() {}

    static String b64url(byte[] b) { return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING); }
    static byte[] unb64url(String s) { return Base64.decode(s, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING); }

    private static SecretKey wrapKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(WRAP_ALIAS)) return ((KeyStore.SecretKeyEntry) ks.getEntry(WRAP_ALIAS, null)).getSecretKey();
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(WRAP_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256).build());
        return g.generateKey();
    }

    static void putSecret(Context c, String name, byte[] plain) throws Exception {
        Cipher ci = Cipher.getInstance("AES/GCM/NoPadding");
        ci.init(Cipher.ENCRYPT_MODE, wrapKey());
        byte[] iv = ci.getIV();
        byte[] ct = ci.doFinal(plain);
        prefs(c).edit().putString(name, b64url(iv) + "." + b64url(ct)).commit();
    }

    static byte[] getSecret(Context c, String name) {
        try {
            String v = prefs(c).getString(name, null);
            if (v == null) return null;
            String[] p = v.split("\\.");
            Cipher ci = Cipher.getInstance("AES/GCM/NoPadding");
            ci.init(Cipher.DECRYPT_MODE, wrapKey(), new GCMParameterSpec(128, unb64url(p[0])));
            return ci.doFinal(unb64url(p[1]));
        } catch (Exception e) {
            return null;
        }
    }

    static void deleteSecret(Context c, String name) { prefs(c).edit().remove(name).commit(); }

    static SharedPreferences prefs(Context c) { return c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    private static ECParameterSpec p256() throws Exception {
        AlgorithmParameters ap = AlgorithmParameters.getInstance("EC");
        ap.init(new ECGenParameterSpec("secp256r1"));
        return ap.getParameterSpec(ECParameterSpec.class);
    }

    /** This device's call key (made once). Returns {private, public}. */
    static KeyPair deviceKey(Context c) throws Exception {
        byte[] priv = getSecret(c, "callKeyPriv");
        String pubS = prefs(c).getString("callKeyPub", null);
        if (priv != null && pubS != null) {
            KeyFactory kf = KeyFactory.getInstance("EC");
            PrivateKey pk = kf.generatePrivate(new PKCS8EncodedKeySpec(priv));
            return new KeyPair(publicFromJwk(new JSONObject(pubS)), pk);
        }
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(new ECGenParameterSpec("secp256r1"), new SecureRandom());
        KeyPair kp = g.generateKeyPair();
        putSecret(c, "callKeyPriv", kp.getPrivate().getEncoded());
        prefs(c).edit().putString("callKeyPub", publicJwk(kp.getPublic()).toString()).commit();
        return kp;
    }

    static boolean hasDeviceKey(Context c) { return prefs(c).getString("callKeyPub", null) != null; }

    static void deleteDeviceKey(Context c) {
        deleteSecret(c, "callKeyPriv");
        prefs(c).edit().remove("callKeyPub").commit();
    }

    private static byte[] fixed32(BigInteger v) {
        byte[] b = v.toByteArray();
        if (b.length == 32) return b;
        byte[] out = new byte[32];
        if (b.length > 32) System.arraycopy(b, b.length - 32, out, 0, 32);
        else System.arraycopy(b, 0, out, 32 - b.length, b.length);
        return out;
    }

    static JSONObject publicJwk(PublicKey k) throws Exception {
        ECPoint w = ((ECPublicKey) k).getW();
        JSONObject j = new JSONObject();
        j.put("kty", "EC");
        j.put("crv", "P-256");
        j.put("x", b64url(fixed32(w.getAffineX())));
        j.put("y", b64url(fixed32(w.getAffineY())));
        return j;
    }

    static PublicKey publicFromJwk(JSONObject j) throws Exception {
        if (!"EC".equals(j.optString("kty")) || !"P-256".equals(j.optString("crv"))) throw new IllegalArgumentException("Not a P-256 key");
        byte[] x = unb64url(j.getString("x")), y = unb64url(j.getString("y"));
        if (x.length != 32 || y.length != 32) throw new IllegalArgumentException("Bad key size");
        ECPoint p = new ECPoint(new BigInteger(1, x), new BigInteger(1, y));
        return KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(p, p256()));
    }

    static byte[] info(String label, String callId, String deviceId) {
        return (label + "|" + callId + "|" + deviceId).getBytes(StandardCharsets.UTF_8);
    }

    private static byte[] hmac(byte[] key, byte[] data) throws Exception {
        Mac m = Mac.getInstance("HmacSHA256");
        m.init(new SecretKeySpec(key, "HmacSHA256"));
        return m.doFinal(data);
    }

    static byte[] key(PrivateKey mine, PublicKey peer, byte[] info) throws Exception {
        KeyAgreement ka = KeyAgreement.getInstance("ECDH");
        ka.init(mine);
        ka.doPhase(peer, true);
        byte[] shared = ka.generateSecret();           // the x coordinate, 32 bytes (same as WebCrypto deriveBits)
        byte[] prk = hmac(SALT, shared);                // HKDF extract
        byte[] t = new byte[info.length + 1];
        System.arraycopy(info, 0, t, 0, info.length);
        t[info.length] = 1;
        return Arrays.copyOf(hmac(prk, t), 32);         // HKDF expand, one block
    }

    static JSONObject seal(byte[] plain, byte[] key, byte[] info) throws Exception {
        byte[] iv = new byte[12];
        new SecureRandom().nextBytes(iv);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
        c.updateAAD(info);
        byte[] ct = c.doFinal(plain);
        JSONObject e = new JSONObject();
        e.put("v", 1);
        e.put("iv", b64url(iv));
        e.put("ct", b64url(ct));
        return e;
    }

    static byte[] open(JSONObject env, byte[] key, byte[] info) throws Exception {
        if (env.optInt("v") != 1) throw new IllegalArgumentException("Unknown envelope");
        byte[] iv = unb64url(env.getString("iv")), ct = unb64url(env.getString("ct"));
        if (iv.length != 12 || ct.length <= 16) throw new IllegalArgumentException("Bad envelope");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
        c.updateAAD(info);
        return c.doFinal(ct);
    }
}
