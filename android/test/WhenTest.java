package uz.soglom.hayot;

import java.text.SimpleDateFormat;
import java.util.*;

public class WhenTest {
  static final TimeZone Z = TimeZone.getTimeZone("Asia/Tashkent"); static final SimpleDateFormat F = new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US);
  static void eq(String now, String t, String from, String to, String want) throws Exception {
    long r = When.next(F.parse(now).getTime(), t, from, to, Z); String g = r < 0 ? "-" : F.format(new Date(r));
    if (!g.equals(want)) throw new AssertionError(now + " " + t + " " + from + ".." + to + ": " + g + " / " + want);
  }
  static void due(String now, String t, String from, String to, String want) throws Exception {
    long r = When.due(F.parse(now).getTime(), t, from, to, Z, 180 * 60_000L); String g = r < 0 ? "-" : F.format(new Date(r));
    if (!g.equals(want)) throw new AssertionError("due " + now + " " + t + ": " + g + " / " + want);
  }
  public static void main(String[] a) throws Exception {
    F.setTimeZone(Z);
    eq("2026-12-30 07:00", "08:00", "", "", "2026-12-30 08:00");
    eq("2026-12-30 08:00", "08:00", "", "", "2026-12-31 08:00");
    // курс эртага бошланади, 7 кун
    eq("2026-12-30 07:00", "08:00", "2026-12-31", "2027-01-06", "2026-12-31 08:00");
    // охирги кун ва ундан кейин
    eq("2027-01-06 07:59", "08:00", "2026-12-31", "2027-01-06", "2027-01-06 08:00");
    eq("2027-01-06 08:00", "08:00", "2026-12-31", "2027-01-06", "-");
    eq("2027-02-01 08:00", "20:00", "2026-12-31", "2027-01-06", "-");
    // доимий курс
    eq("2027-02-01 21:00", "20:00", "2026-12-31", "", "2027-02-02 20:00");
    // 7 кунлик курс роппа-роса 7 марта чалади
    int n = 0; long now = F.parse("2026-12-30 10:00").getTime(); while ((now = When.next(now, "08:00", "2026-12-31", "2027-01-06", Z)) > 0) n++;
    if (n != 7) throw new AssertionError("7 kun: " + n);
    eq("2026-12-30 07:00", "25:00", "", "", "-"); eq("2026-12-30 07:00", "", "", "", "-"); eq("2026-12-30 07:00", "08:00", "x", "", "-");
    due("2026-12-30 08:00", "08:00", "", "", "2026-12-30 08:00"); due("2026-12-30 10:59", "08:00", "", "", "2026-12-30 08:00"); due("2026-12-30 11:01", "08:00", "", "", "-"); due("2026-12-30 07:59", "08:00", "", "", "-");
    due("2026-12-31 00:30", "23:50", "", "", "2026-12-30 23:50"); // ярим тундан кейин ҳам кечаги дори
    due("2026-12-30 09:00", "08:00", "2026-12-31", "", "-"); due("2027-01-07 09:00", "08:00", "2026-12-31", "2027-01-06", "-");
    if (!When.day(F.parse("2026-12-30 23:50").getTime(), Z).equals("2026-12-30")) throw new AssertionError("day");
    System.out.println("WhenTest ok");
  }
}
