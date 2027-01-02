package uz.soglom.hayot;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.print.PrintManager;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Саҳифа (assets/index.html) ва телефон имкониятлари орасидаги кўприк. */
public class MainActivity extends Activity {
  static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
  static final int R_STEP = 1, R_NOTE = 2, R_CAM = 3, R_BLE = 4, A_FILE = 10, A_VOICE = 11;
  private WebView web; private TextToSpeech tts; private volatile boolean ttsOk;
  private Heart heart; private int bleN;
  private ValueCallback<Uri[]> file; private PermissionRequest camera;
  private final ExecutorService io = Executors.newFixedThreadPool(6);

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    heart = new Heart(this, (n, e, a, x, c) -> js("onBle", n, e, a, x, c));
    web = new WebView(this); look(getSharedPreferences("ui", MODE_PRIVATE).getBoolean("dark", false));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100); s.setGeolocationEnabled(false);
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(new Bridge(), "Native");
    web.setWebViewClient(new WebViewClient() {
      /* саҳифа фақат ўз файлини ва YouTube видео расмини юклайди, бошқа ҳеч қандай манзилга сўров кетмайди */
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); String sc = String.valueOf(u.getScheme());
        if (sc.equals("data") || sc.equals("blob")) return null;
        if (HOST.equals(u.getHost()) && "/index.html".equals(u.getPath())) try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException e) { /* пастда 404 */ }
        if ("i.ytimg.com".equals(u.getHost()) && "https".equals(sc) && String.valueOf(u.getPath()).matches("/vi/[A-Za-z0-9_-]{11}/mqdefault\\.jpg")) return null; // видео расми, бошқа ташқи манзил йўқ
        if (HOST.equals(u.getHost()) && String.valueOf(u.getPath()).matches("/img/[a-z0-9_]{1,40}\\.webp")) try { return new WebResourceResponse("image/webp", null, getAssets().open(u.getPath().substring(1))); } catch (IOException e) { /* пастда 404 */ }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest r) {
        if (!HOST.equals(r.getOrigin().getHost()) || r.getResources().length != 1 || !PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r.getResources()[0])) { r.deny(); return; }
        if (has(Manifest.permission.CAMERA)) r.grant(r.getResources()); else { camera = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, R_CAM); }
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (file != null) file.onReceiveValue(null);
        file = cb;
        try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), A_FILE); return true; }
        catch (ActivityNotFoundException e) { file = null; return false; }
      }
    });
    setContentView(web);
    web.loadUrl(HOME);
    tts = new TextToSpeech(this, st -> ttsOk = st == TextToSpeech.SUCCESS);
    if (StepService.on(this)) StepService.start(this, false);
    live = this; if (b == null) google(getIntent());
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); google(i); }
  /* браузердан қайтиш: uz.soglom.hayot://google?t=чипта */
  static volatile MainActivity live; private volatile String goTo = ""; private boolean noteSet;
  private void google(Intent i) {
    String g = i == null ? null : i.getStringExtra("go"); if ("meds".equals(g) || "kor".equals(g) || "steps".equals(g)) { goTo = g; i.removeExtra("go"); }
    Uri u = i == null ? null : i.getData(); if (u == null || !"uz.soglom.hayot".equals(u.getScheme()) || !"google".equals(u.getHost())) return;
    i.setData(null); String t = String.valueOf(u.getQueryParameter("t")); io.execute(() -> js("onGoogle", GAuth.finish(this, t)));
  }

  /* ёруғ ва тунги кўриниш: ойна фони, ҳолат ва навигация қатори */
  @SuppressWarnings("deprecation") private void look(boolean dark) {
    int bg = dark ? Color.rgb(16, 27, 23) : Color.rgb(245, 247, 242); Window w = getWindow();
    web.setBackgroundColor(bg); w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(bg)); w.setStatusBarColor(bg); w.setNavigationBarColor(dark ? Color.rgb(24, 38, 31) : Color.WHITE);
    w.getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
  }

  boolean has(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
  void js(String fn, Object... a) {
    StringBuilder b = new StringBuilder("window." + fn + "&&window." + fn + "(");
    for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i] instanceof String ? JSONObject.quote((String) a[i]).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") : String.valueOf(a[i])); }
    String c = b.append(")").toString();
    runOnUiThread(() -> { if (web != null) web.evaluateJavascript(c, null); });
  }
  void open(Intent i) { runOnUiThread(() -> { try { startActivity(i); } catch (ActivityNotFoundException e) { js("onNoApp"); } }); }

  @Override public void onBackPressed() { web.evaluateJavascript("window.onBack?onBack():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
  @Override protected void onResume() { super.onResume(); web.onResume(); Reminders.all(this); js("onResumeApp"); }
  @Override protected void onPause() { js("onPauseApp"); super.onPause(); }
  @Override protected void onStop() { super.onStop(); if (tts != null) tts.stop(); }
  @Override protected void onDestroy() { if (live == this) live = null; heart.close(); if (tts != null) tts.shutdown(); io.shutdownNow(); WebView w = web; web = null; w.destroy(); super.onDestroy(); }

  /* Bluetooth ҳолати: ok, off, denied, none. ask бўлса, рухсат сўралади */
  void ble(int n, boolean ask) {
    String[] p = Build.VERSION.SDK_INT >= 31 ? new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT} : new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    boolean ok = true; for (String x : p) ok &= has(x);
    if (heart.adapter() != null && !ok && ask) { bleN = n; requestPermissions(p, R_BLE); return; }
    js("onBle", n, "ready", heart.adapter() == null ? "none" : !ok ? "denied" : heart.on() ? "ok" : "off", "", false);
  }

  @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
    boolean ok = g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED;
    if (code == R_CAM && camera != null) { if (ok) camera.grant(camera.getResources()); else camera.deny(); camera = null; }
    if (code == R_STEP) { boolean al = StepService.allowed(this); if (al) StepService.start(this, true); js("onSteps", al); }
    if (code == R_NOTE) { if (ok) Reminders.all(this); js("onNotify", ok); if (!ok && noteSet && Build.VERSION.SDK_INT >= 33 && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) noteSettings(); noteSet = false; }
    if (code == R_BLE) ble(bleN, false);
  }
  private void noteSettings() { open(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }
  @Override protected void onActivityResult(int code, int res, Intent d) {
    if (code == A_FILE && file != null) { file.onReceiveValue(res == RESULT_OK && d != null && d.getData() != null ? new Uri[]{d.getData()} : null); file = null; }
    if (code == A_VOICE) { ArrayList<String> l = res == RESULT_OK && d != null ? d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null; js("onVoice", l == null || l.isEmpty() ? "" : l.get(0)); }
  }

  /** Фақат assets/index.html чақиради: бошқа саҳифа юкланмайди. */
  class Bridge {
    /* қадам */
    @JavascriptInterface public boolean stepsOk() { return StepService.sensor(MainActivity.this) != null; }
    @JavascriptInterface public String steps() { StepLog l = StepService.log(MainActivity.this); synchronized (l) { return l.json(StepService.on(MainActivity.this) && StepService.allowed(MainActivity.this), System.currentTimeMillis()); } }
    @JavascriptInterface public void stepStart(String title, String channel) {
      StepService.prefs(MainActivity.this).edit().putString("title", title).putString("channel", channel).apply();
      ArrayList<String> p = new ArrayList<>();
      if (!StepService.allowed(MainActivity.this)) p.add(Manifest.permission.ACTIVITY_RECOGNITION);
      if (Build.VERSION.SDK_INT >= 33 && !has(Manifest.permission.POST_NOTIFICATIONS)) p.add(Manifest.permission.POST_NOTIFICATIONS);
      runOnUiThread(() -> { if (p.isEmpty()) { StepService.start(MainActivity.this, true); js("onSteps", true); } else requestPermissions(p.toArray(new String[0]), R_STEP); });
    }
    /* уйқу: кеча 20:00 дан бугун 12:00 гача энг узун тинч оралиқ, "23:10,06:40" ёки бўш */
    @JavascriptInterface public String sleep() {
      Calendar k = Calendar.getInstance(); long now = k.getTimeInMillis();
      if (k.get(Calendar.HOUR_OF_DAY) < 5 || !StepService.on(MainActivity.this)) return "";
      k.set(Calendar.HOUR_OF_DAY, 12); k.set(Calendar.MINUTE, 0); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0); long to = Math.min(now, k.getTimeInMillis());
      k.add(Calendar.DATE, -1); k.set(Calendar.HOUR_OF_DAY, 20);
      SleepLog l = StepService.sleep(MainActivity.this); long[] g; synchronized (l) { g = l.guess(k.getTimeInMillis(), to); }
      if (g == null) return "";
      java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("HH:mm", Locale.US); return f.format(new Date(g[0])) + "," + f.format(new Date(g[1]));
    }
    /* видео: алоҳида ойна, кўприксиз */
    @JavascriptInterface public void video(String id, String title, String openText, String closeText) { if (id.matches("[A-Za-z0-9_-]{11}")) open(new Intent(MainActivity.this, VideoActivity.class).putExtra("id", id).putExtra("title", title).putExtra("open", openText).putExtra("close", closeText)); }
    /* янгиликлар */
    @JavascriptInterface public void news() { io.execute(() -> { String s = News.fetch(); if (s != null) { News.seen(MainActivity.this, s, false); js("onNews", 200, s); } }); }
    @JavascriptInterface public String version() { return News.version(MainActivity.this); }
    @JavascriptInterface public void newsJob(boolean on, String lang, String channel) { News.set(MainActivity.this, on, lang, channel); }
    @JavascriptInterface public void stepStop() { StepService.stop(MainActivity.this); }
    @JavascriptInterface public void stepClear() { StepService.stop(MainActivity.this); StepLog l = StepService.log(MainActivity.this); synchronized (l) { l.days.clear(); l.rebase(); } StepService.prefs(MainActivity.this).edit().remove("log").remove("sleep").apply(); SleepLog z = StepService.sleep(MainActivity.this); synchronized (z) { z.off.clear(); z.steps.clear(); z.open = 0; } }
    @JavascriptInterface public void battery() { open(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); }
    @JavascriptInterface public void appSettings() { open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))); }
    @JavascriptInterface public void theme(boolean dark) { getSharedPreferences("ui", MODE_PRIVATE).edit().putBoolean("dark", dark).apply(); runOnUiThread(() -> { if (web != null) look(dark); }); }
    /* эслатма */
    @JavascriptInterface public boolean reminders(String json, String channel) { try { Reminders.prefs(MainActivity.this).edit().putString("channel", channel).apply(); Reminders.set(MainActivity.this, json); return true; } catch (JSONException e) { return false; } }
    /* дори билдиришномаси: рухсат, 10 сонияли синов, «Ичдим» босилганлар ва билдиришномадан очилган саҳифа */
    @JavascriptInterface public boolean medOk() { return Reminders.ok(MainActivity.this); }
    @JavascriptInterface public String medInfo() { try { return Reminders.info(MainActivity.this).toString(); } catch (JSONException | RuntimeException e) { return "{}"; } }
    /* батарея чеклови битта босишда олинади; ойна бўлмаса, созламалар рўйхати очилади */
    @JavascriptInterface public void batteryOff() { runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.fromParts("package", getPackageName(), null))); } catch (RuntimeException e) { battery(); } }); }
    /* ҳар ишлаб чиқарувчининг ўз «автоишга тушириш» ойнаси бор; топилмаса, илова созламаси очилади */
    @JavascriptInterface public void autoStart() { runOnUiThread(() -> {
      String[][] l = {{"com.samsung.android.lool", "com.samsung.android.sm.battery.ui.BatteryActivity"}, {"com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity"}, {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"},
        {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"}, {"com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"}, {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"}, {"com.oplus.safecenter", "com.oplus.safecenter.permission.startup.StartupAppListActivity"},
        {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"}, {"com.transsion.phonemaster", "com.cyin.himgr.autostart.AutoStartActivity"}};
      for (String[] x : l) try { startActivity(new Intent().setComponent(new ComponentName(x[0], x[1]))); return; } catch (RuntimeException e) { /* бу телефонда йўқ */ }
      appSettings(); }); }
    @JavascriptInterface public void soundSettings() { open(new Intent(Settings.ACTION_SOUND_SETTINGS)); }
    @JavascriptInterface public void noteOn() { runOnUiThread(() -> { if (Build.VERSION.SDK_INT >= 33 && !has(Manifest.permission.POST_NOTIFICATIONS)) { noteSet = true; requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, R_NOTE); } else noteSettings(); }); }
    @JavascriptInterface public void medTest(String title, String text, String channel) { Reminders.test(MainActivity.this, title, text, channel); }
    @JavascriptInterface public String medSync() { String g = goTo; goTo = ""; try { return new JSONObject().put("taken", Reminders.taken(MainActivity.this)).put("go", g).toString(); } catch (JSONException e) { return "{}"; } }
    @JavascriptInterface public boolean notifyOk() { return getSystemService(NotificationManager.class).areNotificationsEnabled(); }
    @JavascriptInterface public void askNotify() { runOnUiThread(() -> { if (Build.VERSION.SDK_INT >= 33 && !has(Manifest.permission.POST_NOTIFICATIONS)) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, R_NOTE); }); }
    /* алоқа: рақам теришни ва юборишни фойдаланувчининг ўзи тасдиқлайди */
    @JavascriptInterface public void dial(String n) { if (n.matches("\\+?[0-9]{3,15}")) open(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + n))); }
    @JavascriptInterface public void sms(String n, String t) { if (n.matches("\\+?[0-9]{3,15}")) open(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + n)).putExtra("sms_body", t)); }
    @JavascriptInterface public void share(String t) { open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null)); }
    @JavascriptInterface public void print(String title) { runOnUiThread(() -> ((PrintManager) getSystemService(PRINT_SERVICE)).print(title, web.createPrintDocumentAdapter(title), null)); }
    @JavascriptInterface public void site(String u) { if (u.equals("https://play.google.com/store/apps/details?id=com.legend.eFitness.app.android") || u.equals("https://aistudio.google.com/apikey") || Ver.url(u) || Ver.tg(u)) open(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); }
    /* соат: стандарт Bluetooth пульс хизмати */
    @JavascriptInterface public boolean bleOk() { return getPackageManager().hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE); }
    @JavascriptInterface public void bleReady(int n, boolean ask) { runOnUiThread(() -> ble(n, ask)); }
    @JavascriptInterface public void bleScan(int n) { heart.scan(n); }
    @JavascriptInterface public void bleOpen(int n, String id) { if (id.matches("([0-9A-F]{2}:){5}[0-9A-F]{2}")) heart.open(n, id); else js("onBle", n, "end", "", "", false); }
    @JavascriptInterface public void bleClose() { heart.close(); }
    @JavascriptInterface public void bleEnable() { open(new Intent(android.bluetooth.BluetoothAdapter.ACTION_REQUEST_ENABLE)); }
    /* овоз */
    @JavascriptInterface public void listen(String lang) {
      runOnUiThread(() -> { try { startActivityForResult(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang), A_VOICE); } catch (ActivityNotFoundException e) { js("onNoApp"); } });
    }
    @JavascriptInterface public boolean canSay(String lang) { return ttsOk && tts.isLanguageAvailable(new Locale(lang)) >= TextToSpeech.LANG_AVAILABLE; }
    @JavascriptInterface public void say(String t, String lang) { if (canSay(lang)) { tts.setLanguage(new Locale(lang)); tts.setSpeechRate(.9f); tts.speak(t.substring(0, Math.min(t.length(), 3500)), TextToSpeech.QUEUE_FLUSH, null, "s"); } }
    @JavascriptInterface public void hush() { tts.stop(); }
    /* Google орқали кириш */
    @JavascriptInterface public void gCfg() { io.execute(() -> js("onGoogleCfg", GAuth.ready())); }
    @JavascriptInterface public void gStart() { try { open(new Intent(Intent.ACTION_VIEW, GAuth.start(MainActivity.this))); } catch (java.security.GeneralSecurityException e) { js("onGoogle", 0); } }
    @JavascriptInterface public String gUser() { return GAuth.user(MainActivity.this); }
    @JavascriptInterface public void gOut() { GAuth.out(MainActivity.this); }
    /* AI: калит фақат шу ерда қўшилади */
    @JavascriptInterface public boolean hasKey() { return Secret.has(MainActivity.this); }
    @JavascriptInterface public boolean setKey(String k) { k = k.trim(); return k.length() < 300 && k.matches("[\\x21-\\x7e]*") && Secret.set(MainActivity.this, "", k); }
    /* нусхадаги калит JavaScript'га берилмай сақланади ва нусхадан ўчирилади */
    @JavascriptInterface public boolean pasteKey() {
      ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE); ClipData d = cm.getPrimaryClip(); if (d == null || d.getItemCount() == 0) return false;
      String k = String.valueOf(d.getItemAt(0).coerceToText(MainActivity.this)).trim();
      if (!k.matches("(AIza|AQ\\.)[A-Za-z0-9_.-]{20,280}") || !Secret.set(MainActivity.this, "", k)) return false;
      if (Build.VERSION.SDK_INT >= 28) cm.clearPrimaryClip(); return true;
    }
    @JavascriptInterface public void ai(int id, String model, String body) { io.execute(() -> post(id, model, body)); }
  }

  // Калит бўлса — тўғридан-тўғри Google'га. Бўлмаса — ўз серверимиздаги прокси орқали (калит у ерда).
  static final String AI_PROXY = "https://tibbiyot-eta.vercel.app/api/ai?model=";
  private void post(int id, String model, String body) {
    if (!model.matches("[a-z0-9.-]{3,60}")) { js("onAi", id, 400, ""); return; }
    // voice — серверимиз ўзи овоз моделини танлайди; …-tts — фойдаланувчининг ўз калити билан
    String k = model.equals("voice") ? null : Secret.get(this, ""); boolean proxy = (k == null), tts = model.endsWith("-tts"); int max = tts || proxy && model.equals("voice") ? 8_000_000 : 1_000_000;
    if (tts && proxy) { js("onAi", id, 400, ""); return; }
    HttpURLConnection c = null; int code = 0; String out = "";
    try {
      c = (HttpURLConnection) new URL(proxy ? AI_PROXY + model : tts ? "https://generativelanguage.googleapis.com/v1beta/interactions" : "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent").openConnection();
      c.setRequestMethod("POST"); c.setConnectTimeout(15000); c.setReadTimeout(60000); c.setDoOutput(true); c.setInstanceFollowRedirects(false);
      c.setRequestProperty("Content-Type", "application/json"); if (!proxy) c.setRequestProperty("x-goog-api-key", k);
      else { String g = GAuth.token(this); if (g != null) c.setRequestProperty("Authorization", "Bearer " + g); }
      byte[] d = body.getBytes(StandardCharsets.UTF_8); c.setFixedLengthStreamingMode(d.length);
      try (OutputStream o = c.getOutputStream()) { o.write(d); }
      code = c.getResponseCode();
      try (InputStream i = code < 400 ? c.getInputStream() : c.getErrorStream()) { if (i != null) { ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] f = new byte[8192]; int n; while ((n = i.read(f)) > 0 && b.size() < max) b.write(f, 0, n); out = b.toString("UTF-8"); } }
    } catch (IOException e) { code = 0; out = ""; } finally { if (c != null) c.disconnect(); }
    js("onAi", id, code, out);
  }
}
