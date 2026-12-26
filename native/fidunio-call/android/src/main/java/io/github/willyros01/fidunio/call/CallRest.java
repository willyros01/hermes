package io.github.willyros01.fidunio.call;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The call part's own small door to the FIDUNIO database, so a call can be answered while the app's screens
 * are closed or the phone is locked. Same Firestore rules as the app (signed in as the same person).
 * Blocking calls: always used from a background thread.
 */
final class CallRest {
    static final class HttpError extends Exception {
        final int code;
        HttpError(int code, String body) { super("HTTP " + code + ": " + body); this.code = code; }
    }

    final String projectId, apiKey, uid, installationId, refreshToken;
    /** Simulator tests only: a "demo-" project talks to the local test database instead of Google's servers. */
    private final String emu;
    private String idToken = "";
    private long idTokenUntil = 0;

    CallRest(JSONObject auth) {
        projectId = auth.optString("projectId");
        apiKey = auth.optString("apiKey");
        uid = auth.optString("uid");
        installationId = auth.optString("installationId");
        refreshToken = auth.optString("refreshToken");
        String h = auth.optString("emulatorHost", "");
        emu = projectId.startsWith("demo-") && h.matches("^[A-Za-z0-9.-]{1,64}$") ? h : null;
    }

    private String firestoreRoot() { return emu != null ? "http://" + emu + ":8080/v1" : "https://firestore.googleapis.com/v1"; }

    private String docsName() { return "projects/" + projectId + "/databases/(default)/documents"; }

    private static String[] http(String method, String url, String contentType, String body, String bearer) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(12000);
        c.setRequestMethod(method);
        if (bearer != null) c.setRequestProperty("Authorization", "Bearer " + bearer);
        if (body != null) {
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", contentType);
            try (OutputStream o = c.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
        }
        int code = c.getResponseCode();
        InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        if (in != null) { byte[] buf = new byte[8192]; int n; while ((n = in.read(buf)) > 0) b.write(buf, 0, n); in.close(); }
        c.disconnect();
        return new String[] { String.valueOf(code), b.toString("UTF-8") };
    }

    /** A fresh sign-in pass (Firebase ID token) from the refresh token kept on this device. */
    synchronized String token() throws Exception {
        if (!idToken.isEmpty() && System.currentTimeMillis() < idTokenUntil) return idToken;
        String[] r = http("POST", (emu != null ? "http://" + emu + ":9099/securetoken.googleapis.com" : "https://securetoken.googleapis.com") + "/v1/token?key=" + apiKey, "application/x-www-form-urlencoded",
                "grant_type=refresh_token&refresh_token=" + URLEncoder.encode(refreshToken, "UTF-8"), null);
        if (!"200".equals(r[0])) throw new HttpError(Integer.parseInt(r[0]), r[1]);
        JSONObject j = new JSONObject(r[1]);
        if (!uid.equals(j.optString("user_id"))) throw new HttpError(401, "Signed in as someone else");
        idToken = j.getString("id_token");
        idTokenUntil = System.currentTimeMillis() + (Long.parseLong(j.optString("expires_in", "3600")) - 120) * 1000L;
        return idToken;
    }

    /** One document as plain values, or null if it does not exist. */
    JSONObject get(String path) throws Exception {
        String[] r = http("GET", firestoreRoot() + "/" + docsName() + "/" + path, null, null, token());
        if ("404".equals(r[0])) return null;
        if (!"200".equals(r[0])) throw new HttpError(Integer.parseInt(r[0]), r[1]);
        return plainFields(new JSONObject(r[1]).optJSONObject("fields"));
    }

    /** All-or-nothing commit: every write succeeds, or none. */
    void commit(JSONArray writes) throws Exception {
        JSONObject body = new JSONObject().put("writes", writes);
        String[] r = http("POST", firestoreRoot() + "/" + docsName() + ":commit", "application/json", body.toString(), token());
        if (!"200".equals(r[0])) throw new HttpError(Integer.parseInt(r[0]), r[1]);
    }

    /** A FIDUNIO server task (Firebase callable function). */
    JSONObject callable(String name, JSONObject data) throws Exception {
        String[] r = http("POST", (emu != null ? "http://" + emu + ":5001/" + projectId + "/us-central1/" + name : "https://us-central1-" + projectId + ".cloudfunctions.net/" + name), "application/json",
                new JSONObject().put("data", data).toString(), token());
        if (!"200".equals(r[0])) throw new HttpError(Integer.parseInt(r[0]), r[1]);
        return new JSONObject(r[1]).optJSONObject("result");
    }

    // ---- building writes ----

    static String quote(String seg) { return "`" + seg.replace("\\", "\\\\").replace("`", "\\`") + "`"; }
    static String quotePath(String path) {
        StringBuilder b = new StringBuilder();
        for (String s : path.split("\\.")) { if (b.length() > 0) b.append('.'); b.append(quote(s)); }
        return b.toString();
    }

    private JSONArray transforms(List<String> serverTimeFields) throws Exception {
        JSONArray t = new JSONArray();
        for (String f : serverTimeFields) t.put(new JSONObject().put("fieldPath", quotePath(f)).put("setToServerValue", "REQUEST_TIME"));
        return t;
    }

    JSONObject createWrite(String path, JSONObject fields, List<String> serverTimeFields) throws Exception {
        JSONObject w = new JSONObject()
                .put("update", new JSONObject().put("name", docsName() + "/" + path).put("fields", typedFields(fields)))
                .put("currentDocument", new JSONObject().put("exists", false));
        if (!serverTimeFields.isEmpty()) w.put("updateTransforms", transforms(serverTimeFields));
        return w;
    }

    /** Change some fields; keys may be dotted, e.g. "parts.<uid>". */
    JSONObject updateWrite(String path, Map<String, Object> fields, List<String> serverTimeFields) throws Exception {
        JSONObject nested = new JSONObject();
        JSONArray mask = new JSONArray();
        for (Map.Entry<String, Object> e : fields.entrySet()) {
            String k = e.getKey();
            mask.put(quotePath(k));
            int dot = k.indexOf('.');
            if (dot > 0) {
                String top = k.substring(0, dot);
                JSONObject m = nested.optJSONObject(top);
                if (m == null) { m = new JSONObject(); nested.put(top, m); }
                m.put(k.substring(dot + 1), e.getValue());
            } else nested.put(k, e.getValue());
        }
        JSONObject w = new JSONObject()
                .put("update", new JSONObject().put("name", docsName() + "/" + path).put("fields", typedFields(nested)))
                .put("updateMask", new JSONObject().put("fieldPaths", mask))
                .put("currentDocument", new JSONObject().put("exists", true));
        if (!serverTimeFields.isEmpty()) w.put("updateTransforms", transforms(serverTimeFields));
        return w;
    }

    // ---- Firestore value encoding ----

    static JSONObject typed(Object v) throws Exception {
        if (v instanceof String) return new JSONObject().put("stringValue", v);
        if (v instanceof Boolean) return new JSONObject().put("booleanValue", v);
        if (v instanceof Integer || v instanceof Long) return new JSONObject().put("integerValue", String.valueOf(v));
        if (v instanceof Double) return new JSONObject().put("doubleValue", v);
        if (v instanceof JSONObject) return new JSONObject().put("mapValue", new JSONObject().put("fields", typedFields((JSONObject) v)));
        if (v instanceof JSONArray) {
            JSONArray a = (JSONArray) v, out = new JSONArray();
            for (int i = 0; i < a.length(); i++) out.put(typed(a.get(i)));
            return new JSONObject().put("arrayValue", new JSONObject().put("values", out));
        }
        return new JSONObject().put("nullValue", JSONObject.NULL);
    }

    static JSONObject typedFields(JSONObject m) throws Exception {
        JSONObject out = new JSONObject();
        Iterator<String> it = m.keys();
        while (it.hasNext()) { String k = it.next(); out.put(k, typed(m.get(k))); }
        return out;
    }

    static Object plain(JSONObject v) throws Exception {
        if (v.has("stringValue")) return v.getString("stringValue");
        if (v.has("booleanValue")) return v.getBoolean("booleanValue");
        if (v.has("integerValue")) return Long.parseLong(v.getString("integerValue"));
        if (v.has("doubleValue")) return v.getDouble("doubleValue");
        if (v.has("timestampValue")) return v.getString("timestampValue");
        if (v.has("mapValue")) return plainFields(v.getJSONObject("mapValue").optJSONObject("fields"));
        if (v.has("arrayValue")) {
            JSONArray a = v.getJSONObject("arrayValue").optJSONArray("values"), out = new JSONArray();
            if (a != null) for (int i = 0; i < a.length(); i++) out.put(plain(a.getJSONObject(i)));
            return out;
        }
        return JSONObject.NULL;
    }

    static JSONObject plainFields(JSONObject f) throws Exception {
        JSONObject out = new JSONObject();
        if (f == null) return out;
        Iterator<String> it = f.keys();
        while (it.hasNext()) { String k = it.next(); out.put(k, plain(f.getJSONObject(k))); }
        return out;
    }
}
