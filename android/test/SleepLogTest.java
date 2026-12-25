package uz.soglom.hayot;

public class SleepLogTest {
  static int bad = 0; static final long M = 60_000, H = 60 * M, D0 = 1_000 * 24 * H;
  static String f(long[] g) { return g == null ? "yo'q" : hm(g[0]) + "-" + hm(g[1]); }
  static String hm(long t) { long m = (t - D0) / M % 1440; return String.format("%02d:%02d", m / 60, m % 60); }
  static long at(int day, int h, int m) { return D0 + ((day * 24L + h) * 60 + m) * M; }
  static void eq(String n, String got, String want) { boolean ok = got.equals(want); if (!ok) bad++; System.out.println((ok ? "ok   " : "XATO ") + n + " " + got + (ok ? "" : " / " + want)); }
  static void q(SleepLog l, long a, long b) { l.screenOff(a); l.screenOn(b); }
  static String night(SleepLog l) { return f(l.guess(at(0, 20, 0), at(1, 12, 0))); }
  public static void main(String[] a) {
    SleepLog l = new SleepLog(); q(l, at(0, 19, 0), at(0, 21, 0)); q(l, at(0, 23, 10), at(1, 6, 40)); q(l, at(1, 6, 50), at(1, 9, 0)); eq("oddiy tun", night(l), "23:10-06:40");
    eq("saqlab qayta o'qish", night(SleepLog.load(l.save())), "23:10-06:40");
    l = new SleepLog(); q(l, at(0, 23, 0), at(1, 3, 0)); q(l, at(1, 3, 2), at(1, 7, 0)); eq("soatga qaradi, 2 daqiqa", night(l), "23:00-07:00");
    l = new SleepLog(); q(l, at(0, 23, 0), at(1, 3, 0)); q(l, at(1, 3, 40), at(1, 7, 30)); eq("40 daqiqa uyg'oq", night(l), "23:00-03:00");
    l = new SleepLog(); l.screenOff(at(0, 21, 0)); for (int i = 0; i < 60; i++) l.step(at(0, 22, i)); l.screenOn(at(1, 6, 0)); eq("telefon cho'ntakda yurdi", night(l), "23:00-06:00");
    l = new SleepLog(); l.screenOff(at(0, 23, 0)); l.step(at(1, 2, 0)); l.step(at(1, 2, 1)); l.screenOn(at(1, 6, 0)); eq("kechasi 2 daqiqa yurdi", night(l), "23:00-06:00");
    l = new SleepLog(); q(l, at(0, 23, 0), at(1, 1, 30)); eq("3 soatdan qisqa", night(l), "yo'q");
    l = new SleepLog(); q(l, at(1, 13, 0), at(1, 19, 0)); eq("kunduzi, tungi smena", night(l), "yo'q");
    l = new SleepLog(); q(l, at(0, 18, 0), at(1, 14, 0)); eq("oyna chegarasi", night(l), "20:00-12:00");
    l = new SleepLog(); l.screenOff(at(0, 22, 30)); l.restart(at(1, 7, 0), true, true); eq("telefon tunda o'chiq edi", night(l), "22:30-07:00");
    l = new SleepLog(); l.screenOff(at(0, 20, 30)); l.restart(at(1, 7, 0), true, false); eq("xizmat to'xtagan, noma'lum", night(l), "yo'q");
    l = new SleepLog(); l.screenOff(at(0, 23, 0)); l.restart(at(1, 2, 0), false, false); l.screenOn(at(1, 6, 0)); eq("xizmat tunda qayta tushdi", night(l), "23:00-06:00");
    eq("bo'sh", night(new SleepLog()), "yo'q"); eq("buzilgan yozuv", night(SleepLog.load("x;1-;q")), "yo'q");
    l = new SleepLog(); for (int i = 0; i < 100; i++) { q(l, at(i, 23, 0), at(i + 1, 6, 0)); l.step(at(i, 15, 0)); } eq("eskisi o'chadi", l.off.size() + "," + l.steps.size(), "3,2");
    System.out.println(bad == 0 ? "uyqu: hammasi o'tdi" : bad + " ta xato"); System.exit(bad == 0 ? 0 : 1);
  }
}
