package uz.soglom.hayot;

import java.util.*;

/** Эслатманинг навбатдаги вақти. from/to (йил-ой-кун) бўш бўлса, чегара йўқ. */
final class When {
  static long next(long now, String t, String from, String to, TimeZone z) {
    int h, m; long a, b;
    try {
      if (!t.matches("([01]\\d|2[0-3]):[0-5]\\d")) return -1;
      h = Integer.parseInt(t.substring(0, 2)); m = Integer.parseInt(t.substring(3)); a = day(from, 0, 0, z); b = day(to, h, m, z);
    } catch (RuntimeException e) { return -1; }
    Calendar k = Calendar.getInstance(z); k.setTimeInMillis(Math.max(now, a));
    k.set(Calendar.HOUR_OF_DAY, h); k.set(Calendar.MINUTE, m); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
    if (k.getTimeInMillis() <= now) k.add(Calendar.DATE, 1);
    return b > 0 && k.getTimeInMillis() > b ? -1 : k.getTimeInMillis();
  }
  /** Охирги ўтган вақт, window'дан эски бўлмаса. Бўлмаса -1 */
  static long due(long now, String t, String from, String to, TimeZone z, long window) { long d = next(now - window - 1, t, from, to, z); return d > now ? -1 : d; }
  static String day(long at, TimeZone z) { Calendar k = Calendar.getInstance(z); k.setTimeInMillis(at); return String.format(Locale.US, "%04d-%02d-%02d", k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DATE)); }
  private static long day(String d, int h, int m, TimeZone z) {
    if (d == null || d.isEmpty()) return 0;
    String[] p = d.split("-"); Calendar k = Calendar.getInstance(z); k.clear(); k.set(Integer.parseInt(p[0]), Integer.parseInt(p[1]) - 1, Integer.parseInt(p[2]), h, m, 0); return k.getTimeInMillis();
  }
}
