package uz.soglom.hayot;

import android.app.Activity;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;

/** YouTube плеери алоҳида ойнада: бу WebView'да Native кўприк йўқ, калит, қадам ва SMS унга кўринмайди. */
public class VideoActivity extends Activity {
  static final String ORIGIN = "https://uz.soglom.hayot";
  private WebView web; private FrameLayout full; private View custom; private WebChromeClient.CustomViewCallback done;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    String id = String.valueOf(getIntent().getStringExtra("id")), title = getIntent().getStringExtra("title"), other = getIntent().getStringExtra("open");
    if (!id.matches("[A-Za-z0-9_-]{11}")) { finish(); return; }
    float d = getResources().getDisplayMetrics().density; int p = Math.round(16 * d);
    LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setBackgroundColor(Color.rgb(14, 75, 53)); box.setFitsSystemWindows(true);
    LinearLayout top = new LinearLayout(this); top.setGravity(Gravity.CENTER_VERTICAL);
    Button back = new Button(this, null, android.R.attr.borderlessButtonStyle); back.setText("✕"); back.setTextColor(Color.WHITE); back.setTextSize(22); back.setContentDescription(getIntent().getStringExtra("close")); back.setOnClickListener(v -> finish());
    TextView t = new TextView(this); t.setText(title); t.setTextColor(Color.WHITE); t.setTextSize(17); t.setMaxLines(2); t.setPadding(0, p / 2, p, p / 2);
    top.addView(back, new LinearLayout.LayoutParams(Math.round(56 * d), Math.round(56 * d))); top.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
    web = new WebView(this); web.setBackgroundColor(Color.BLACK);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setGeolocationEnabled(false); s.setMediaPlaybackRequiresUserGesture(false);
    web.setWebViewClient(new WebViewClient() {
      /* плеердан ташқарига ўтиш фақат YouTube иловаси ёки браузерида очилади */
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (!r.isForMainFrame()) return false; String h = String.valueOf(r.getUrl().getHost()); if ("https".equals(r.getUrl().getScheme()) && (h.equals("youtu.be") || h.equals("youtube.com") || h.endsWith(".youtube.com"))) out(r.getUrl()); return true; }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail x) { finish(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onShowCustomView(View v, CustomViewCallback c) { if (custom != null) { c.onCustomViewHidden(); return; } custom = v; done = c; full.addView(v, new FrameLayout.LayoutParams(-1, -1)); box.setVisibility(View.GONE); bars(false); }
      @Override public void onHideCustomView() { if (custom == null) return; full.removeView(custom); custom = null; box.setVisibility(View.VISIBLE); bars(true); done.onCustomViewHidden(); }
    });
    Button o = new Button(this); o.setText(other); o.setAllCaps(false); o.setTextSize(16); o.setOnClickListener(v -> out(Uri.parse("https://www.youtube.com/watch?v=" + id)));
    box.addView(top); box.addView(web, new LinearLayout.LayoutParams(-1, 0, 1)); LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, Math.round(56 * d)); lp.setMargins(p, p / 2, p, p / 2); box.addView(o, lp);
    full = new FrameLayout(this); full.setBackgroundColor(Color.BLACK); full.addView(box, new FrameLayout.LayoutParams(-1, -1)); setContentView(full);
    /* YouTube манзилсиз саҳифани рад этади (153-хато), шунинг учун base ва referrer берилади */
    web.loadDataWithBaseURL(ORIGIN + "/", "<!DOCTYPE html><meta name=viewport content='width=device-width,initial-scale=1'><meta name=referrer content='strict-origin-when-cross-origin'><style>html,body{margin:0;height:100%;background:#000}iframe{width:100%;height:100%;border:0}</style>"
        + "<iframe src='https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1&rel=0&autoplay=1&origin=" + ORIGIN + "' referrerpolicy='strict-origin-when-cross-origin' allow='autoplay; encrypted-media; fullscreen; picture-in-picture' allowfullscreen></iframe>", "text/html", "utf-8", null);
  }
  private void out(Uri u) { try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* браузер йўқ */ } }
  @SuppressWarnings("deprecation") private void bars(boolean show) { getWindow().getDecorView().setSystemUiVisibility(show ? 0 : View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY); }
  @Override public void onBackPressed() { if (custom != null) web.getWebChromeClient().onHideCustomView(); else super.onBackPressed(); }
  @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
  @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
  @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
