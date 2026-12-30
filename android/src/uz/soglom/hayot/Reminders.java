package uz.soglom.hayot;

import android.app.*;
import android.content.*;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import java.util.*;
import org.json.*;

/**
 * Кунлик эслатмалар. Рўйхат: [{"id":1,"t":"08:00","title":"…","text":"…"}].
 * Дорида қўшимча: k (калит: сана|вақт|ном), from, to, done (ичилган кун), ok/later (тугма ёзувлари), ch (канал номи).
 */
public class Reminders extends BroadcastReceiver {
  // CH янгиланди: Android канал яратилгандан кейин унинг товушини ўзгартирмайди, шунинг учун янги ном
  static final String CH = "reminders2", OLDCH = "reminders", MED = "meds2", OLDMED = "meds1", P = "uz.soglom.hayot.";
  static final String ACT = P + "REMIND", DONE = P + "DONE", LATER = P + "LATER", AGAIN = P + "AGAIN", TEST = P + "TEST", WAKE = P + "WAKE";
  static final long MIN = 60_000L, LATE = 180 * MIN, FRESH = 10 * MIN; // телефон ўчиқ бўлган бўлса, 3 соатгача кечиккан дори ҳам айтилади
  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("rem", Context.MODE_PRIVATE); }

  static JSONArray list(Context c) { return arr(c, "list"); }
  private static JSONArray arr(Context c, String key) { try { return new JSONArray(prefs(c).getString(key, "[]")); } catch (JSONException e) { return new JSONArray(); } }
  static String key(JSONObject o) { return o == null ? "" : o.optString("k"); }
  private static JSONObject find(Context c, String k) { JSONArray l = list(c); for (int i = 0; i < l.length(); i++) if (!k.isEmpty() && k.equals(key(l.optJSONObject(i)))) return l.optJSONObject(i); return null; }

  static synchronized void set(Context c, String json) throws JSONException {
    JSONArray n = new JSONArray(json), o = list(c); Set<String> had = new HashSet<>(), open = new HashSet<>(); String today = When.day(System.currentTimeMillis(), TimeZone.getDefault());
    for (int i = 0; i < n.length(); i++) if (!today.equals(n.getJSONObject(i).optString("done"))) open.add(key(n.getJSONObject(i)));
    AlarmManager am = c.getSystemService(AlarmManager.class);
    for (int i = 0; i < o.length(); i++) { am.cancel(pi(c, o.getJSONObject(i).getInt("id"))); String k = key(o.getJSONObject(i)); had.add(k); if (!k.isEmpty() && !open.contains(k)) clear(c, k); }
    prefs(c).edit().putString("list", n.toString()).apply();
    // янги киритилган дорининг вақти ҳозир ёки 10 дақиқа ичида ўтган бўлса, дарҳол айтилади, ундан эскиси айтилмайди
    for (int i = 0; i < n.length(); i++) { JSONObject x = n.getJSONObject(i); if (!key(x).isEmpty() && !had.contains(key(x))) { long d = dueAt(x); if (d > 0 && d < System.currentTimeMillis() - FRESH) first(c, When.day(d, TimeZone.getDefault()) + "|" + key(x)); } }
    all(c);
  }
  static synchronized void all(Context c) { plan(c); MedJob.set(c, list(c).length() > 0); MedService.sync(c); }
  static synchronized void plan(Context c) { JSONArray l = list(c); for (int i = 0; i < l.length(); i++) next(c, l.optJSONObject(i)); late(c); }
  /** Навбатдаги дори вақти, 0 — йўқ */
  static long nextMed(Context c) { return nextOf(c, false); }
  private static long nextOf(Context c, boolean pills) {
    JSONArray l = list(c); long next = 0;
    for (int i = 0; i < l.length(); i++) { JSONObject o = l.optJSONObject(i); if (key(o).isEmpty() || pills && visit(key(o))) continue; long t = When.next(System.currentTimeMillis(), o.optString("t"), o.optString("from"), o.optString("to"), TimeZone.getDefault()); if (t > 0 && (next == 0 || t < next)) next = t; }
    return next;
  }
  /** Соқчи фақат яқин (36 соат) эслатма учун туради: бир ойдан кейинги кўрик учун доимий билдиришнома керак эмас */
  static long soon(Context c) { long t = nextMed(c); return t > 0 && t - System.currentTimeMillis() < 36 * 60 * MIN ? t : 0; }
  /** Поликлиника кўриги: калити v билан бошланади, дориники сана билан */
  static boolean visit(String k) { return k.startsWith("v"); }
  /** Илова тилидаги ёзув: рўйхат билан бирга келади */
  static String word(Context c, String k, String def) { JSONArray l = list(c); for (int i = 0; i < l.length(); i++) { JSONObject o = l.optJSONObject(i); if (o != null && !o.optString(k).isEmpty()) return o.optString(k); } return def; }
  static void wake(Context c, long ms) { alarm(c, System.currentTimeMillis() + ms, PendingIntent.getBroadcast(c, 0, new Intent(c, Reminders.class).setAction(WAKE).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT), false); }

  /** Вақти ўтган, лекин ҳали айтилмаган ва ичилмаган дорилар */
  static synchronized void late(Context c) { JSONArray l = list(c); for (int i = 0; i < l.length(); i++) { JSONObject o = l.optJSONObject(i); if (!key(o).isEmpty()) med(c, o, due(o)); } }
  private static long dueAt(JSONObject o) { return When.due(System.currentTimeMillis(), o.optString("t"), o.optString("from"), o.optString("to"), TimeZone.getDefault(), LATE); }
  private static String due(JSONObject o) { long d = dueAt(o); return d < 0 ? null : When.day(d, TimeZone.getDefault()); }
  private static void med(Context c, JSONObject o, String day) {
    // рухсат ҳали берилмаган бўлса, «айтилди» деб белгиланмайди: рухсат берилгач дарҳол келади
    if (day == null || day.equals(o.optString("done")) || !ok(c) || !first(c, day + "|" + key(o))) return;
    // 12 дақиқадан кўп кечикса, телефон иловани тўхтатган бўлиши мумкин: илова буни айтади
    prefs(c).edit().putBoolean("missed", System.currentTimeMillis() - dueAt(o) > 12 * MIN).apply();
    show(c, o, day); again(c, key(o), day, 15);
  }
  /** «Юринг» эслатмаси: бугунги қадам min'га етган бўлса жим. Қадам саналаётган бўлса, қанча қолгани ёзилади */
  private static void walk(Context c, JSONObject o) {
    if (When.day(System.currentTimeMillis(), TimeZone.getDefault()).equals(o.optString("done"))) return;
    if (!StepService.on(c)) { show(c, o, null); return; }
    long n = StepService.today(c), left = o.optInt("min") - n; if (left <= 0) return;
    try { show(c, new JSONObject(o.toString()).put("text", o.optString("left").replace("{n}", num(n)).replace("{m}", num(left))), null); } catch (JSONException e) { show(c, o, null); }
  }
  private static String num(long n) { return String.format(Locale.US, "%,d", n).replace(',', ' '); }
  /** Ҳар дори вақти бир марта айтилади. Охирги 200 та ёзув сақланади */
  private static boolean first(Context c, String mark) {
    JSONArray s = arr(c, "shown"), n = new JSONArray(); for (int i = Math.max(0, s.length() - 199); i < s.length(); i++) n.put(s.optString(i));
    for (int i = 0; i < s.length(); i++) if (mark.equals(s.optString(i))) return false;
    prefs(c).edit().putString("shown", n.put(mark).toString()).apply(); return true;
  }

  static PendingIntent pi(Context c, int id) { return PendingIntent.getBroadcast(c, id, new Intent(c, Reminders.class).setAction(ACT).addFlags(Intent.FLAG_RECEIVER_FOREGROUND).putExtra("id", id), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
  private static PendingIntent act(Context c, String a, String k, String day) { return PendingIntent.getBroadcast(c, 0, new Intent(c, Reminders.class).setAction(a).addFlags(Intent.FLAG_RECEIVER_FOREGROUND).setData(Uri.fromParts("med", k, null)).putExtra("k", k).putExtra("day", day), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
  static PendingIntent openApp(Context c, boolean med) { return openApp(c, med ? "meds" : ""); }
  private static PendingIntent openApp(Context c, String go) { Intent i = new Intent(c, MainActivity.class); if (!go.isEmpty()) i.putExtra("go", go); return PendingIntent.getActivity(c, go.isEmpty() ? 0 : go.equals("kor") ? 4 : go.equals("steps") ? 5 : 3, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }

  static void next(Context c, JSONObject o) {
    if (o == null) return;
    long at = When.next(System.currentTimeMillis(), o.optString("t"), o.optString("from"), o.optString("to"), TimeZone.getDefault());
    if (at > 0) alarm(c, at, pi(c, o.optInt("id")), !key(o).isEmpty()); // -1: курс тугаган
  }
  /** Дори учун будильник тури: батарея тежалаётганда ҳам кечикмайди */
  private static void alarm(Context c, long at, PendingIntent p, boolean clock) {
    AlarmManager am = c.getSystemService(AlarmManager.class);
    if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    else if (clock) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, openApp(c, true)), p);
    else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
  }
  private static void again(Context c, String k, String day, int min) { alarm(c, System.currentTimeMillis() + min * MIN, act(c, AGAIN, k, day), false); }
  static void test(Context c, String title, String text, String channel) {
    prefs(c).edit().putString("tt", title).putString("tx", text).putString("medch", channel).apply();
    alarm(c, System.currentTimeMillis() + 10_000L, PendingIntent.getBroadcast(c, 0, new Intent(c, Reminders.class).setAction(TEST).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT), true);
  }
  private static void clear(Context c, String k) { c.getSystemService(NotificationManager.class).cancel(k, 1); c.getSystemService(AlarmManager.class).cancel(act(c, AGAIN, k, "")); }

  @Override public void onReceive(Context c, Intent i) { synchronized (Reminders.class) { handle(c, String.valueOf(i.getAction()), i); } }
  private static void handle(Context c, String a, Intent i) {
    String k = i.getStringExtra("k"), day = i.getStringExtra("day"); JSONObject m = k == null ? null : find(c, k);
    if (a.equals(ACT)) {
      int id = i.getIntExtra("id", -1); JSONArray l = list(c);
      for (int n = 0; n < l.length(); n++) { JSONObject o = l.optJSONObject(n); if (o == null || o.optInt("id") != id) continue; if (o.optInt("min") > 0) walk(c, o); else if (key(o).isEmpty()) show(c, o, null); else med(c, o, due(o)); next(c, o); }
      if (soon(c) > 0) MedService.sync(c);
    } else if (a.equals(AGAIN)) { if (m != null && !String.valueOf(day).equals(m.optString("done"))) show(c, m, day); }
    else if (a.equals(LATER) && k != null) { clear(c, k); again(c, k, day, 10); }
    else if (a.equals(DONE) && k != null) {
      clear(c, k); JSONArray l = list(c), t = arr(c, "taken");
      try { for (int n = 0; n < l.length(); n++) if (k.equals(key(l.optJSONObject(n)))) l.getJSONObject(n).put("done", day); t.put(new JSONObject().put("d", day).put("k", k)); } catch (JSONException e) { return; }
      prefs(c).edit().putString("list", l.toString()).putString("taken", t.toString()).apply();
      MainActivity x = MainActivity.live; if (x != null) x.js("onMed");
    } else if (a.equals(TEST)) { try { show(c, new JSONObject().put("title", prefs(c).getString("tt", "")).put("text", prefs(c).getString("tx", "")).put("ch", prefs(c).getString("medch", "")), ""); } catch (JSONException e) { /* бўлмайди */ } }
    else { all(c); if (StepService.on(c)) StepService.start(c, false); } // қайта ёқилди, янгиланди ёки соат ўзгарди
  }

  /** Билдиришномада «Ичдим» босилган дорилар, илова ўқигач ўчади */
  static synchronized JSONArray taken(Context c) { JSONArray t = arr(c, "taken"); prefs(c).edit().remove("taken").apply(); return t; }
  static boolean ok(Context c) { NotificationManager nm = c.getSystemService(NotificationManager.class); NotificationChannel h = nm.getNotificationChannel(MED); return nm.areNotificationsEnabled() && (h == null || h.getImportance() != NotificationManager.IMPORTANCE_NONE); }

  /** Хабар нега келмаслиги мумкинлиги: илова шунга қараб нимани ёқиш кераклигини айтади */
  static JSONObject info(Context c) throws JSONException {
    long next = nextOf(c, true);
    ActivityManager a = c.getSystemService(ActivityManager.class); android.media.AudioManager v = c.getSystemService(android.media.AudioManager.class);
    return new JSONObject().put("next", next).put("any", nextMed(c)).put("missed", prefs(c).getBoolean("missed", false)).put("brand", Build.MANUFACTURER.toLowerCase(Locale.US)).put("ok", ok(c)).put("exact", Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms())
        .put("bat", c.getSystemService(android.os.PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName())).put("bg", Build.VERSION.SDK_INT < 28 || !a.isBackgroundRestricted()).put("vol", v.getStreamVolume(android.media.AudioManager.STREAM_ALARM) > 0);
  }

  /** day: null — оддий эслатма, "" — синов, бўлмаса дори куни */
  static void show(Context c, JSONObject o, String day) {
    NotificationManager nm = c.getSystemService(NotificationManager.class); boolean med = day != null; String id = med ? MED : CH, k = key(o);
    NotificationChannel ch = new NotificationChannel(id, med ? o.optString("ch", "Дори") : prefs(c).getString("channel", "Эслатмалар"), NotificationManager.IMPORTANCE_HIGH);
    ch.enableVibration(true); ch.setVibrationPattern(med ? new long[]{0, 600, 300, 600, 300, 600} : new long[]{0, 400, 200, 400}); ch.enableLights(true);
    // дори будильник овозида чалинади: телефон «овозсиз» ҳолатда бўлса ҳам эшитилади
    Uri tone = android.media.RingtoneManager.getDefaultUri(med ? android.media.RingtoneManager.TYPE_ALARM : android.media.RingtoneManager.TYPE_NOTIFICATION);
    if (tone == null) tone = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_NOTIFICATION);
    ch.setSound(tone,
        new android.media.AudioAttributes.Builder().setUsage(med ? android.media.AudioAttributes.USAGE_ALARM : android.media.AudioAttributes.USAGE_NOTIFICATION).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
    nm.createNotificationChannel(ch);
    try { nm.deleteNotificationChannel(OLDCH); nm.deleteNotificationChannel(OLDMED); } catch (RuntimeException e) { /* эски товушсиз канал тозаланади */ }
    // дори номи қулфланган экранда кўринмайди
    Notification.Builder b = new Notification.Builder(c, id).setSmallIcon(R.drawable.ic_note).setColor(0xFF176B4B).setAutoCancel(true).setContentIntent(openApp(c, visit(k) ? "kor" : med ? "meds" : o.optInt("min") > 0 ? "steps" : "")).setCategory(med ? Notification.CATEGORY_ALARM : Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PRIVATE)
        .setPublicVersion(new Notification.Builder(c, id).setSmallIcon(R.drawable.ic_note).setContentTitle(o.optString("title")).build())
        .setContentTitle(o.optString("title")).setContentText(o.optString("text")).setStyle(new Notification.BigTextStyle().bigText(o.optString("text"))).setShowWhen(true);
    if (!k.isEmpty()) { Icon ic = Icon.createWithResource(c, R.drawable.ic_note); b.addAction(new Notification.Action.Builder(ic, o.optString("ok"), act(c, DONE, k, day)).build()).addAction(new Notification.Action.Builder(ic, o.optString("later"), act(c, LATER, k, day)).build()); }
    if (med) nm.notify(k.isEmpty() ? "test" : k, 1, b.build()); else nm.notify(o.optInt("min") > 0 ? 1020 : 1000 + o.optInt("id"), b.build()); // «юринг» хабарлари йиғилиб қолмайди, янгиси эскисини алмаштиради
  }
}
