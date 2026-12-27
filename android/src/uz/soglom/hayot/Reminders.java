package uz.soglom.hayot;

import android.app.*;
import android.content.*;
import android.os.Build;
import java.util.*;
import org.json.*;

/** Кунлик эслатмалар. Рўйхат: [{"id":1,"t":"08:00","title":"…","text":"…"}] */
public class Reminders extends BroadcastReceiver {
  // CH янгиланди: Android канал яратилгандан кейин унинг товушини ўзгартирмайди, шунинг учун янги ном
  static final String CH = "reminders2", OLDCH = "reminders", ACT = "uz.soglom.hayot.REMIND";
  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("rem", Context.MODE_PRIVATE); }

  static JSONArray list(Context c) { try { return new JSONArray(prefs(c).getString("list", "[]")); } catch (JSONException e) { return new JSONArray(); } }

  static void set(Context c, String json) throws JSONException {
    JSONArray n = new JSONArray(json), o = list(c);
    AlarmManager am = c.getSystemService(AlarmManager.class);
    for (int i = 0; i < o.length(); i++) am.cancel(pi(c, o.getJSONObject(i).getInt("id")));
    prefs(c).edit().putString("list", n.toString()).apply();
    all(c);
  }
  static void all(Context c) { JSONArray l = list(c); for (int i = 0; i < l.length(); i++) next(c, l.optJSONObject(i)); }

  static PendingIntent pi(Context c, int id) { return PendingIntent.getBroadcast(c, id, new Intent(c, Reminders.class).setAction(ACT).putExtra("id", id), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }

  static void next(Context c, JSONObject o) {
    if (o == null) return;
    String[] t = o.optString("t").split(":");
    Calendar k = Calendar.getInstance();
    try { k.set(Calendar.HOUR_OF_DAY, Integer.parseInt(t[0])); k.set(Calendar.MINUTE, Integer.parseInt(t[1])); } catch (RuntimeException e) { return; }
    k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
    if (k.getTimeInMillis() <= System.currentTimeMillis()) k.add(Calendar.DATE, 1);
    AlarmManager am = c.getSystemService(AlarmManager.class); PendingIntent p = pi(c, o.optInt("id"));
    if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), p);
    else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), p);
  }

  @Override public void onReceive(Context c, Intent i) {
    if (!ACT.equals(i.getAction())) { all(c); if (StepService.on(c)) StepService.start(c, false); return; }
    int id = i.getIntExtra("id", -1); JSONArray l = list(c);
    for (int k = 0; k < l.length(); k++) { JSONObject o = l.optJSONObject(k); if (o != null && o.optInt("id") == id) { show(c, id, o); next(c, o); } }
  }

  static void show(Context c, int id, JSONObject o) {
    NotificationManager nm = c.getSystemService(NotificationManager.class);
    NotificationChannel ch = new NotificationChannel(CH, prefs(c).getString("channel", "Эслатмалар"), NotificationManager.IMPORTANCE_HIGH);
    ch.enableVibration(true); ch.setVibrationPattern(new long[]{0, 400, 200, 400}); ch.enableLights(true);
    ch.setSound(android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_NOTIFICATION),
        new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
    nm.createNotificationChannel(ch);
    try { nm.deleteNotificationChannel(OLDCH); } catch (RuntimeException e) { /* эски товушсиз канал тозаланади */ }
    PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    // дори номи қулфланган экранда кўринмайди
    nm.notify(1000 + id, new Notification.Builder(c, CH).setSmallIcon(R.drawable.ic_note).setColor(0xFF176B4B).setAutoCancel(true).setContentIntent(open).setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PRIVATE)
        .setPublicVersion(new Notification.Builder(c, CH).setSmallIcon(R.drawable.ic_note).setContentTitle(o.optString("title")).build())
        .setContentTitle(o.optString("title")).setContentText(o.optString("text")).build());
  }
}
