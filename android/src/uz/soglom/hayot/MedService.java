package uz.soglom.hayot;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.os.*;
import java.text.SimpleDateFormat;
import java.util.*;

/**
 * Дори соқчиси. Илова ёпилганда ҳам тизим жараённи ўлдирмаслиги учун доимий билдиришнома билан туради, интернет керак эмас.
 * Хабарнинг ўзини будильник (Reminders) чиқаради, бу ерда ҳар дақиқада ўтиб кетмагани қайта текширилади.
 */
public class MedService extends Service {
  static final String CH = "medwatch"; static final int NOTE = 2;
  private final Handler tick = new Handler(Looper.getMainLooper());
  private String shown = "";

  /** Дори бўлса ёқади, қолмаса ўчиради */
  static void sync(Context c) {
    Intent i = new Intent(c, MedService.class);
    if (Reminders.nextMed(c) == 0) { c.stopService(i); return; }
    try { c.startForegroundService(i); } catch (RuntimeException e) { /* фондан бошлаш тақиқланган: будильник барибир ишлайди */ }
  }

  @Override public void onCreate() {
    super.onCreate();
    NotificationChannel ch = new NotificationChannel(CH, Reminders.word(this, "wt", "Дори эслатмаси ёқилган"), NotificationManager.IMPORTANCE_LOW);
    ch.setShowBadge(false); getSystemService(NotificationManager.class).createNotificationChannel(ch);
  }

  @Override public int onStartCommand(Intent i, int flags, int id) {
    long next = Reminders.nextMed(this);
    try {
      if (Build.VERSION.SDK_INT >= 34) startForeground(NOTE, note(next), ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE); else startForeground(NOTE, note(next));
    } catch (RuntimeException e) { stopSelf(); return START_NOT_STICKY; }
    if (next == 0) { end(); return START_NOT_STICKY; }
    if (i == null) Reminders.plan(this); // тизим ўчириб қайта кўтарди: будильниклар қайта қўйилади
    tick.removeCallbacksAndMessages(null); tick.postDelayed(this::check, 60_000);
    return START_STICKY;
  }
  private void check() {
    Reminders.late(this); long next = Reminders.nextMed(this);
    if (next == 0) { end(); return; }
    String was = shown; Notification n = note(next); if (!was.equals(shown)) getSystemService(NotificationManager.class).notify(NOTE, n);
    tick.postDelayed(this::check, 60_000);
  }
  private void end() { tick.removeCallbacksAndMessages(null); stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); }

  /** Дори номи ёзилмайди: бу ёзув доим кўриниб туради */
  private Notification note(long next) {
    TimeZone z = TimeZone.getDefault(); String today = When.day(System.currentTimeMillis(), z);
    shown = next == 0 ? "" : Reminders.word(this, "wn", "Кейингиси") + ": " + new SimpleDateFormat(today.equals(When.day(next, z)) ? "HH:mm" : "dd.MM HH:mm", Locale.US).format(new Date(next));
    return new Notification.Builder(this, CH).setSmallIcon(R.drawable.ic_note).setColor(0xFF176B4B).setOngoing(true).setShowWhen(false).setOnlyAlertOnce(true)
        .setContentIntent(Reminders.openApp(this, true)).setContentTitle(Reminders.word(this, "wt", "Дори эслатмаси ёқилган")).setContentText(shown).build();
  }

  /** Илова рўйхатдан суриб ташланди: баъзи телефонлар жараённи ўлдиради, 3 сониядан кейин қайта уйғонади */
  @Override public void onTaskRemoved(Intent i) { Reminders.wake(this, 3000); super.onTaskRemoved(i); }
  @Override public void onDestroy() { tick.removeCallbacksAndMessages(null); super.onDestroy(); }
  @Override public IBinder onBind(Intent i) { return null; }
}
