package uz.soglom.hayot;

import android.content.*;
import android.net.Uri;
import android.util.Base64;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import org.json.*;

/** Google орқали кириш: телефон браузерида. Google пароли иловага кўринмайди, калит эса JavaScript'га берилмайди. */
final class GAuth {
  static final String API = "https://tibbiyot-eta.vercel.app/api/google";
  private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("google", Context.MODE_PRIVATE); }
  private static String b64(byte[] b) { return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING); }

  /** Чипта фақат шу телефондаги махфий сон билан ишлайди: бошқа илова ушлаб қолса ҳам фойдасиз */
  static Uri start(Context c) throws GeneralSecurityException {
    byte[] r = new byte[32]; new SecureRandom().nextBytes(r); String v = b64(r);
    prefs(c).edit().putString("v", v).commit();
    return Uri.parse(API + "?app=1&ch=" + b64(MessageDigest.getInstance("SHA-256").digest(v.getBytes(StandardCharsets.US_ASCII))));
  }
  /** 1: кирилди, 0: бекор ёки рад, -1: интернет йўқ */
  static int finish(Context c, String ticket) {
    String v = prefs(c).getString("v", ""); prefs(c).edit().clear().commit();
    if (v.isEmpty() || !ticket.matches("[A-Za-z0-9_-]{60,3000}")) return 0;
    try {
      String s = http(new JSONObject().put("ticket", ticket).put("verifier", v).toString()); if (s == null) return 0;
      JSONObject j = new JSONObject(s); if (!j.getString("token").matches("[A-Za-z0-9_.-]{40,200}")) return 0;
      return Secret.set(c, "g", j.toString()) ? 1 : 0;
    } catch (JSONException e) { return 0; } catch (IOException e) { return -1; }
  }
  private static JSONObject saved(Context c) { try { String s = Secret.get(c, "g"); return s == null ? null : new JSONObject(s); } catch (JSONException e) { return null; } }
  static String token(Context c) { JSONObject j = saved(c); return j == null ? null : j.optString("token"); }
  /** Саҳифага фақат исм ва почта берилади */
  static String user(Context c) { JSONObject j = saved(c); try { return j == null ? "" : new JSONObject().put("name", j.optString("name")).put("email", j.optString("email")).toString(); } catch (JSONException e) { return ""; } }
  static void out(Context c) { Secret.set(c, "g", ""); prefs(c).edit().clear().apply(); }
  static boolean ready() { try { String s = http(null); return s != null && new JSONObject(s).optBoolean("on"); } catch (IOException | JSONException e) { return false; } }

  private static String http(String body) throws IOException {
    HttpURLConnection h = (HttpURLConnection) new URL(body == null ? API + "?cfg=1" : API).openConnection();
    try {
      h.setConnectTimeout(15000); h.setReadTimeout(20000); h.setInstanceFollowRedirects(false);
      if (body != null) { byte[] d = body.getBytes(StandardCharsets.UTF_8); h.setRequestMethod("POST"); h.setDoOutput(true); h.setRequestProperty("Content-Type", "application/json"); h.setFixedLengthStreamingMode(d.length); try (OutputStream o = h.getOutputStream()) { o.write(d); } }
      if (h.getResponseCode() != 200) return null;
      ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] f = new byte[4096]; int n;
      try (InputStream i = h.getInputStream()) { while ((n = i.read(f)) > 0 && b.size() < 20_000) b.write(f, 0, n); }
      return b.toString("UTF-8");
    } finally { h.disconnect(); }
  }
}
