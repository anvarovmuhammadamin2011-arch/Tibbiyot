package uz.soglom.hayot;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.*;
import android.os.*;
import android.provider.Settings;
import java.text.SimpleDateFormat;
import java.util.*;

/** Экран ўчиқ бўлса ҳам қадам санайди: тизим датчиги ҳисоби ва доимий билдиришнома. */
public class StepService extends Service implements SensorEventListener {
  static final String CH = "steps";
  private static StepLog log;
  private static SleepLog sleep;
  private long saved, shown, boot;
  /* уйқу тахмини учун фақат экран ўчган ва ёнган вақт ёзилади */
  private final BroadcastReceiver screen = new BroadcastReceiver() {
    @Override public void onReceive(Context c, Intent i) { SleepLog l = sleep(c); long t = System.currentTimeMillis(); synchronized (l) { if (Intent.ACTION_SCREEN_OFF.equals(i.getAction())) l.screenOff(t); else l.screenOn(t); } flushSleep(); }
  };

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("steps", Context.MODE_PRIVATE); }
  static synchronized StepLog log(Context c) { if (log == null) log = StepLog.load(prefs(c).getString("log", "")); return log; }
  static synchronized SleepLog sleep(Context c) { if (sleep == null) sleep = SleepLog.load(prefs(c).getString("sleep", "")); return sleep; }
  static boolean on(Context c) { return prefs(c).getBoolean("on", false); }
  static Sensor sensor(Context c) { return ((SensorManager) c.getSystemService(SENSOR_SERVICE)).getDefaultSensor(Sensor.TYPE_STEP_COUNTER); }
  static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 29 || c.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED; }

  static void start(Context c, boolean byUser) {
    if (!allowed(c) || sensor(c) == null) return;
    if (byUser) { StepLog l = log(c); synchronized (l) { l.rebase(); } }
    prefs(c).edit().putBoolean("on", true).apply();
    try { c.startForegroundService(new Intent(c, StepService.class)); } catch (RuntimeException e) { /* фондан бошлаш тақиқланган: илова очилганда қайта уринади */ }
  }
  static void stop(Context c) { prefs(c).edit().putBoolean("on", false).apply(); c.stopService(new Intent(c, StepService.class)); }

  @Override public void onCreate() {
    super.onCreate();
    boot = Settings.Global.getInt(getContentResolver(), Settings.Global.BOOT_COUNT, 0);
    NotificationChannel ch = new NotificationChannel(CH, prefs(this).getString("channel", "Қадам санаш"), NotificationManager.IMPORTANCE_LOW);
    ch.setShowBadge(false);
    getSystemService(NotificationManager.class).createNotificationChannel(ch);
    SleepLog l = sleep(this);
    synchronized (l) { l.restart(System.currentTimeMillis(), getSystemService(PowerManager.class).isInteractive(), prefs(this).getLong("sleepBoot", boot) != boot); }
    prefs(this).edit().putLong("sleepBoot", boot).apply(); flushSleep();
    IntentFilter f = new IntentFilter(Intent.ACTION_SCREEN_OFF); f.addAction(Intent.ACTION_SCREEN_ON); registerReceiver(screen, f);
  }

  @Override public int onStartCommand(Intent i, int flags, int id) {
    try {
      if (Build.VERSION.SDK_INT >= 34) startForeground(1, note(), ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH); else startForeground(1, note());
    } catch (RuntimeException e) { stopSelf(); return START_NOT_STICKY; }
    SensorManager m = (SensorManager) getSystemService(SENSOR_SERVICE);
    m.unregisterListener(this);
    if (!on(this) || !allowed(this) || !m.registerListener(this, sensor(this), SensorManager.SENSOR_DELAY_NORMAL, 1_000_000)) { stopSelf(); return START_NOT_STICKY; }
    return START_STICKY;
  }

  private Notification note() {
    Long n = today();
    PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    return new Notification.Builder(this, CH).setSmallIcon(R.drawable.ic_note).setColor(0xFF176B4B).setOngoing(true).setShowWhen(false).setOnlyAlertOnce(true).setContentIntent(open)
        .setContentTitle(prefs(this).getString("title", "Бугунги қадамлар")).setContentText(String.format(Locale.US, "%,d", n).replace(',', ' ')).build();
  }
  private long today() { return today(this); }
  static long today(Context c) { StepLog l = log(c); synchronized (l) { StepLog.Day d = l.days.get(day(System.currentTimeMillis())); return d == null ? 0 : d.s; } }
  static String day(long t) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t)); }

  @Override public void onSensorChanged(SensorEvent e) {
    long now = System.currentTimeMillis(), t = now - Math.max(0, (SystemClock.elapsedRealtimeNanos() - e.timestamp) / 1_000_000);
    if (t > now || now - t > 86_400_000L) t = now; // баъзи телефонларда вақт белгиси нотўғри
    StepLog l = log(this);
    long dn; synchronized (l) { dn = l.event((long) e.values[0], t, day(t), boot); }
    if (dn > 0) { SleepLog z = sleep(this); synchronized (z) { z.step(t); } }
    if (now - saved > 15_000) { saved = now; flush(); }
    if (now - shown > 10_000) { shown = now; getSystemService(NotificationManager.class).notify(1, note()); }
  }
  private void flushSleep() { SleepLog l = sleep(this); String s; synchronized (l) { s = l.save(); } prefs(this).edit().putString("sleep", s).apply(); }
  private void flush() { flushSleep(); StepLog l = log(this); String s; synchronized (l) { s = l.save(); } prefs(this).edit().putString("log", s).apply(); }
  @Override public void onAccuracyChanged(Sensor s, int a) { }
  @Override public void onDestroy() { ((SensorManager) getSystemService(SENSOR_SERVICE)).unregisterListener(this); unregisterReceiver(screen); flush(); super.onDestroy(); }
  @Override public IBinder onBind(Intent i) { return null; }
}
