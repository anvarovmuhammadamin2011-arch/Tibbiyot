package uz.soglom.hayot;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import java.io.*;
import java.net.*;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.*;

/** Админ киритган янгиликлар. Фақат битта манзилдан ўқийди, фойдаланувчи ҳақида ҳеч нарса юбормайди. */
public class News extends JobService {
  static final String URL = "https://tibbiyot-eta.vercel.app/api/content", CH = "news";
  static final int JOB = 7; static final long EVERY = 2 * 3_600_000L;
  private volatile Thread work;

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("news", MODE_PRIVATE); }

  static void set(Context c, boolean on, String lang, String channel) {
    prefs(c).edit().putBoolean("on", on).putString("lang", lang).putString("channel", channel).apply();
    JobScheduler j = c.getSystemService(JobScheduler.class);
    if (!on) { j.cancel(JOB); return; }
    JobInfo o = j.getPendingJob(JOB); if (o == null || o.getIntervalMillis() != EVERY) j.schedule(new JobInfo.Builder(JOB, new ComponentName(c, News.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(EVERY).setPersisted(true).build());
  }

  static String version(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (android.content.pm.PackageManager.NameNotFoundException e) { return ""; } }

  /** null — хато */
  static String fetch() {
    HttpURLConnection h = null;
    try {
      h = (HttpURLConnection) new URL(URL).openConnection();
      h.setConnectTimeout(15000); h.setReadTimeout(20000); h.setInstanceFollowRedirects(false); h.setRequestProperty("Accept", "application/json");
      if (h.getResponseCode() != 200 || !String.valueOf(h.getContentType()).contains("json")) return null;
      ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] f = new byte[8192]; int n;
      try (InputStream i = h.getInputStream()) { while ((n = i.read(f)) > 0) { b.write(f, 0, n); if (b.size() > 1_000_000) return null; } }
      return b.toString("UTF-8");
    } catch (IOException e) { return null; } finally { if (h != null) h.disconnect(); }
  }

  /** Илова очиқ пайтда кўрилган ёзувлар қайта билдирилмайди. show=false: фақат кўрилган деб белгилаш */
  static synchronized void seen(Context c, String json, boolean show) {
    try {
      JSONObject all = new JSONObject(json); JSONArray l = all.optJSONArray("items"); if (l == null) return;
      Set<String> old = prefs(c).getStringSet("seen", null), now = new HashSet<>(); String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()), lang = prefs(c).getString("lang", "cy");
      int shown = 0;
      for (int i = 0; i < l.length(); i++) {
        JSONObject x = l.optJSONObject(i); if (x == null || x.optString("type").equals("veg")) continue;
        String from = x.optString("from"), to = x.optString("to"), id = x.optString("id");
        if (from.compareTo(today) > 0 || (!to.isEmpty() && to.compareTo(today) < 0)) continue;
        now.add(id);
        if (show && old != null && !old.contains(id) && shown < 3) { shown++; note(c, id, pick(x.optJSONObject("t"), lang), pick(x.optJSONObject("b"), lang)); }
      }
      prefs(c).edit().putStringSet("seen", now).apply();
      /* янги версия ҳақида бир марта: ҳавола текширилган бўлсагина */
      JSONObject app = all.optJSONObject("app"); String v = app == null ? "" : app.optString("name");
      if (app != null && Ver.url(app.optString("url")) && Ver.newer(v, version(c)) && !v.equals(prefs(c).getString("ver", ""))) { if (show) note(c, "app", "Соғлом ҳаёт 30+ " + v, pick(app.optJSONObject("b"), lang)); prefs(c).edit().putString("ver", v).apply(); }
    } catch (JSONException e) { /* бузуқ жавоб */ }
  }
  static String pick(JSONObject o, String lang) { if (o == null) return ""; String s = o.optString(lang); return s.isEmpty() ? o.optString("cy", "").isEmpty() ? o.optString("ru") : o.optString("cy") : s; }

  static void note(Context c, String id, String title, String text) {
    if (title.isEmpty()) return;
    NotificationManager m = c.getSystemService(NotificationManager.class);
    m.createNotificationChannel(new NotificationChannel(CH, prefs(c).getString("channel", "Янгиликлар"), NotificationManager.IMPORTANCE_DEFAULT));
    PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    m.notify(id, 2000, new Notification.Builder(c, CH).setSmallIcon(R.drawable.ic_note).setColor(0xFF176B4B).setAutoCancel(true).setContentIntent(open).setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text.length() > 400 ? text.substring(0, 400) + "…" : text)).build());
  }

  @Override public boolean onStartJob(JobParameters p) {
    Reminders.all(this); // телефон будильникни ўчириб қўйган бўлса, қайта қўйилади
    int h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY); if (h < 8 || h >= 22) return false; // тунда безовта қилмайди, эрталаб кўрсатади
    work = new Thread(() -> { String s = fetch(); if (s != null && work == Thread.currentThread()) seen(this, s, true); if (work == Thread.currentThread()) jobFinished(p, false); });
    work.start(); return true;
  }
  @Override public boolean onStopJob(JobParameters p) { work = null; return false; }
}
