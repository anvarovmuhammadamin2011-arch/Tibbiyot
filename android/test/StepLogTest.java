package uz.soglom.hayot;

public class StepLogTest {
  static int bad = 0;
  static void eq(String n, double got, double want, double tol) { boolean ok = Math.abs(got - want) <= tol; if (!ok) bad++; System.out.println((ok ? "ok   " : "XATO ") + n + " " + got + " / " + want); }
  public static void main(String[] a) {
    StepLog l = new StepLog(); String d1 = "2026-12-25", d2 = "2026-12-26"; long t = 1_000_000;
    eq("birinchi hodisa faqat boshlang'ich nuqta", l.event(5000, t, d1, 1), 0, 0);
    for (int i = 1; i <= 1100; i++) l.event(5000 + i, t += 60000 / 110, d1, 1);
    eq("1100 qadam", l.days.get(d1).s, 1100, 0);
    eq("10 daqiqa", l.days.get(d1).ms / 60000, 10, .05);
    eq("MET-daqiqa (110/daq = 4 MET)", l.days.get(d1).mm, 40, .5);
    l.event(6100 + 50, t += 3_600_000, d1, 1);
    eq("tanaffusdan keyin 50 qadam", l.days.get(d1).s, 1150, 0);
    eq("tanaffus yurish vaqtiga qo'shilmaydi", l.days.get(d1).ms / 60000, 10.5, .05);
    StepLog r = StepLog.load(l.save());
    eq("saqlab qayta o'qish", r.days.get(d1).s, 1150, 0); eq("nuqta saqlandi", r.last, 6150, 0);
    r.event(30, t += 60000, d1, 2); eq("telefon o'chib yondi", r.days.get(d1).s, 1180, 0);
    r.event(9000, t += 60000, d1, 3); eq("o'chib yongach hisob kattaroq", r.days.get(d1).s, 10180, 0);
    r.event(9010, t += 6000, d2, 3); eq("yangi kun", r.days.get(d2).s, 10, 0); eq("eski kun o'zgarmadi", r.days.get(d1).s, 10180, 0);
    r.rebase(); r.event(12000, t += 6000, d2, 3); eq("o'chiq paytdagi qadam qo'shilmaydi", r.days.get(d2).s, 10, 0);
    eq("buzilgan yozuv", StepLog.load("x;y").days.size(), 0, 0);
    for (int i = 0; i < 120; i++) r.event(12001 + i, t += 600, String.format("2027-%02d-%02d", 1 + i / 28, 1 + i % 28), 3);
    eq("90 kundan ortig'i o'chadi", r.days.size(), 90, 0);
    eq("MET 60", StepLog.met(60), 2, 0); eq("MET 80", StepLog.met(80), 2.5, 0); eq("MET 130", StepLog.met(130), 6, 0);
    System.out.println(l.json(true, t).substring(0, 40));
    System.out.println(bad == 0 ? "hammasi o'tdi" : bad + " ta xato"); System.exit(bad == 0 ? 0 : 1);
  }
}
