package uz.soglom.hayot;

import android.app.Activity;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;

/** YouTube плеери бутун экранда, ётиқ ҳолатда. Алоҳида ойна: бу WebView'да Native кўприк йўқ, калит, қадам ва SMS унга кўринмайди. */
public class VideoActivity extends Activity {
  static final String ORIGIN = "https://uz.soglom.hayot";
  private WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    String id = String.valueOf(getIntent().getStringExtra("id")), other = getIntent().getStringExtra("open");
    if (!id.matches("[A-Za-z0-9_-]{11}")) { finish(); return; }
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams a = getWindow().getAttributes(); a.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; getWindow().setAttributes(a); }
    float d = getResources().getDisplayMetrics().density;
    /* ёпиш тугмаси ён чеккада: видеонинг устини тўсмайди, телефон экрани видеодан кенгроқ */
    LinearLayout box = new LinearLayout(this); box.setBackgroundColor(Color.BLACK);
    Button back = new Button(this, null, android.R.attr.borderlessButtonStyle); back.setText("✕"); back.setTextColor(Color.WHITE); back.setTextSize(24); back.setPadding(0, 0, 0, 0); back.setContentDescription(getIntent().getStringExtra("close")); back.setOnClickListener(v -> finish());
    web = new WebView(this); web.setBackgroundColor(Color.BLACK);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setGeolocationEnabled(false); s.setMediaPlaybackRequiresUserGesture(false);
    web.setWebViewClient(new WebViewClient() {
      /* видео шу ерда кўрилади; плеердаги YouTube ҳаволаси тасодифан босилса, аввал сўралади */
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (!r.isForMainFrame()) return false; String h = String.valueOf(r.getUrl().getHost()); if ("https".equals(r.getUrl().getScheme()) && (h.equals("youtu.be") || h.equals("youtube.com") || h.endsWith(".youtube.com"))) leave(r.getUrl(), other); return true; }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail x) { finish(); return true; }
    });
    box.addView(back, new LinearLayout.LayoutParams(Math.round(56 * d), Math.round(56 * d))); box.addView(web, new LinearLayout.LayoutParams(0, -1, 1));
    setContentView(box); bars();
    /* YouTube манзилсиз саҳифани рад этади (153-хато), шунинг учун base ва referrer берилади */
    web.loadDataWithBaseURL(ORIGIN + "/", "<!DOCTYPE html><meta name=viewport content='width=device-width,initial-scale=1'><meta name=referrer content='strict-origin-when-cross-origin'><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{width:100%;height:100%;border:0;display:block}</style>"
        + "<iframe src='https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1&rel=0&autoplay=1&fs=0&origin=" + ORIGIN + "' referrerpolicy='strict-origin-when-cross-origin' allow='autoplay; encrypted-media; picture-in-picture'></iframe>", "text/html", "utf-8", null);
  }
  private void leave(Uri u, String text) { if (!isFinishing()) new android.app.AlertDialog.Builder(this).setTitle(text + "?").setPositiveButton(text, (x, y) -> out(u)).setNegativeButton(String.valueOf(getIntent().getStringExtra("close")), null).show(); }
  private void out(Uri u) { try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* браузер йўқ */ } }
  @SuppressWarnings("deprecation") private void bars() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) bars(); }
  @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
  @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
  @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
