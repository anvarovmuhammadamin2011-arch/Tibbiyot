package uz.soglom.hayot;

import java.util.*;

/** Экран ўчиқ ва қадам йўқ оралиқлардан уйқу вақтини тахмин қилади. Android'га боғлиқ эмас, натижани одам тасдиқлайди. */
final class SleepLog {
  static final long MIN = 60_000, GAP = 5 * MIN, LEAST = 180 * MIN, KEEP = 48 * 60 * MIN;
  final List<long[]> off = new ArrayList<>(); // экран ўчиқ оралиқлар
  final TreeSet<Long> steps = new TreeSet<>(); // қадам бўлган дақиқалар
  long open = 0; // экран ўчган вақт, ёниқ бўлса 0

  void screenOff(long t) { if (open == 0) open = t; }
  void screenOn(long t) { if (open > 0 && t > open) off.add(new long[]{open, t}); open = 0; prune(t); }
  void step(long t) { steps.add(t / MIN); }
  /** Хизмат қайта ишга тушди. Экран ёниқ ва телефон ўчиб ёнмаган бўлса, орада нима бўлгани номаълум: очиқ оралиқ ташланади */
  void restart(long t, boolean screenOn, boolean rebooted) { if (screenOn) { if (rebooted) screenOn(t); else open = 0; } else if (open == 0) open = t; }

  private void prune(long t) { off.removeIf(o -> o[1] < t - KEEP); steps.headSet((t - KEEP) / MIN).clear(); while (off.size() > 600) off.remove(0); }

  /** from..to ичидаги энг узун тинч оралиқ, 3 соатдан қисқа бўлса null. 5 дақиқагача уйғониш уйқуни бўлмайди */
  long[] guess(long from, long to) {
    List<long[]> q = new ArrayList<>();
    for (long[] o : off) {
      long a = Math.max(o[0], from), b = Math.min(o[1], to);
      if (b <= a) continue;
      for (long m : steps.subSet(a / MIN, true, b / MIN, true)) { long s = Math.max(a, m * MIN), e = Math.min(b, (m + 1) * MIN); if (s > a) q.add(new long[]{a, s}); a = Math.max(a, e); }
      if (b > a) q.add(new long[]{a, b});
    }
    q.sort((x, y) -> Long.compare(x[0], y[0]));
    long[] best = null, c = null;
    for (long[] x : q) {
      if (c != null && x[0] - c[1] <= GAP) c[1] = Math.max(c[1], x[1]); else c = new long[]{x[0], x[1]};
      if (best == null || c[1] - c[0] > best[1] - best[0]) best = c;
    }
    return best != null && best[1] - best[0] >= LEAST ? best : null;
  }

  String save() {
    StringBuilder b = new StringBuilder().append(open).append(';');
    for (long[] o : off) b.append(o[0]).append('-').append(o[1]).append(',');
    b.append(';'); for (long s : steps) b.append(s).append(',');
    return b.toString();
  }
  static SleepLog load(String s) {
    SleepLog l = new SleepLog();
    if (s == null || s.isEmpty()) return l;
    try {
      String[] p = s.split(";", -1); l.open = Long.parseLong(p[0]);
      for (String o : p[1].split(",")) if (!o.isEmpty()) { int i = o.indexOf('-'); l.off.add(new long[]{Long.parseLong(o.substring(0, i)), Long.parseLong(o.substring(i + 1))}); }
      for (String x : p[2].split(",")) if (!x.isEmpty()) l.steps.add(Long.parseLong(x));
    } catch (RuntimeException e) { return new SleepLog(); }
    return l;
  }
}
