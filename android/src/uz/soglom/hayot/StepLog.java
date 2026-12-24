package uz.soglom.hayot;

import java.util.TreeMap;

/** Қадам датчигининг умумий ҳисобидан кунлик қадам, юриш вақти ва MET-дақиқани йиғади. Android'га боғлиқ эмас. */
final class StepLog {
  static final class Day { long s; double ms, mm; }
  final TreeMap<String, Day> days = new TreeMap<>();
  long last = -1, lastT = 0, boot = -1;
  double cad = 0;

  /** maket/src/pedo.js даги walkMET билан бир хил */
  static double met(double c) { return c <= 60 ? 2 : c < 100 ? 2 + (c - 60) / 40 : Math.min(6, 3 + (c - 100) / 10); }

  /** total: датчик ёқилгандан бери (телефон ўчиб ёнса 0 дан) қадамлар; t: девор соати, мс. Қайтаради: янги қадамлар */
  long event(long total, long t, String day, long bootNo) {
    boolean first = last < 0, rebooted = !first && (bootNo != boot || total < last);
    long dn = first ? 0 : rebooted ? total : total - last, dt = t - lastT;
    last = total; lastT = t; boot = bootNo;
    if (dn <= 0) return 0;
    double ms;
    if (!rebooted && dt >= dn * 200 && dt <= dn * 2000) { ms = dt; cad = 60000.0 * dn / dt; }
    else { ms = dn * 600.0; cad = 100; } // суръат номаълум: 100 қадам/дақ деб олинади
    Day d = days.get(day);
    if (d == null) { days.put(day, d = new Day()); while (days.size() > 90) days.remove(days.firstKey()); }
    d.s += dn; d.ms += ms; d.mm += met(cad) * ms / 60000;
    return dn;
  }

  /** Фойдаланувчи қайта ёққанда ўчиқ турган пайтдаги қадамлар қўшилмайди */
  void rebase() { last = -1; cad = 0; }

  String save() {
    StringBuilder b = new StringBuilder(last + "," + lastT + "," + boot);
    for (java.util.Map.Entry<String, Day> e : days.entrySet()) { Day d = e.getValue(); b.append(';').append(e.getKey()).append(',').append(d.s).append(',').append(Math.round(d.ms)).append(',').append(d.mm); }
    return b.toString();
  }

  static StepLog load(String s) {
    StepLog l = new StepLog();
    if (s == null || s.isEmpty()) return l;
    try {
      String[] p = s.split(";"), h = p[0].split(",");
      l.last = Long.parseLong(h[0]); l.lastT = Long.parseLong(h[1]); l.boot = Long.parseLong(h[2]);
      for (int i = 1; i < p.length; i++) { String[] f = p[i].split(","); Day d = new Day(); d.s = Long.parseLong(f[1]); d.ms = Double.parseDouble(f[2]); d.mm = Double.parseDouble(f[3]); l.days.put(f[0], d); }
    } catch (RuntimeException e) { return new StepLog(); }
    return l;
  }

  String json(boolean on, long now) {
    StringBuilder b = new StringBuilder("{\"on\":" + on + ",\"cad\":" + (now - lastT < 6000 ? Math.round(cad) : 0) + ",\"days\":{");
    boolean c = false;
    for (java.util.Map.Entry<String, Day> e : days.entrySet()) { Day d = e.getValue(); if (c) b.append(','); c = true; b.append('"').append(e.getKey()).append("\":[").append(d.s).append(',').append(Math.round(d.ms / 1000)).append(',').append(d.mm).append(']'); }
    return b.append("}}").toString();
  }
}
