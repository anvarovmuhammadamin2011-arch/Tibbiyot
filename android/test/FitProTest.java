package uz.soglom.hayot;

import java.time.LocalDateTime;

public class FitProTest {
  static void eq(String n, Object a, Object b) { if (!a.equals(b)) throw new AssertionError(n + ": " + a + " / kutilgan " + b); }
  static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x & 255)); return s.toString(); }
  static byte[] un(String s) { s = s.replace(" ", ""); byte[] b = new byte[s.length() / 2]; for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(s.substring(2 * i, 2 * i + 2), 16); return b; }

  public static void main(String[] a) {
    // ҳақиқий билагузукдан олинган, ҳужжатда келтирилган пакетлар
    eq("salom", hex(FitPro.hello()), "cd000612010a000102");
    byte[] p = un("cd 00 11 15 01 0e 00 0c 2b 04 00 01 00 01 43 94 62 5c 48 53");
    LocalDateTime t = LocalDateTime.of(2021, 8, 4, 23, 0, 36);
    eq("puls", FitPro.hr(p, t.plusSeconds(20)), 83);
    eq("yarim tundan keyin", FitPro.hr(p, t.plusMinutes(5)), 83);
    eq("vaqt chegarasidan oshsa", FitPro.hr(p, t.plusMinutes(62)), -1);
    eq("kechagi o'lchov", FitPro.hr(p, t.plusDays(1)), -1);
    eq("tasdiq", hex(FitPro.ack(p)), "dc00051501001401");
    eq("hisobotda qiymat yo'q", FitPro.kind(p), "cd 15/0e 20");

    eq("o'lchash", hex(FitPro.measure()), "cd00061201180001" + "01");
    byte[] w = FitPro.time(LocalDateTime.of(2027, 1, 2, 18, 5, 9)); int v = (w[8] & 255) << 24 | (w[9] & 255) << 16 | (w[10] & 255) << 8 | w[11] & 255;
    eq("vaqt boshi", hex(w).substring(0, 16), "cd00091201010004");
    eq("vaqt", (v >>> 26) + "-" + (v >> 22 & 15) + "-" + (v >> 17 & 31) + " " + (v >> 12 & 31) + ":" + (v >> 6 & 63) + ":" + (v & 63), "27-1-2 18:5:9");

    byte[] z = p.clone(); z[19] = 0; eq("taqilmagan", FitPro.hr(z, t), -1);
    z = p.clone(); z[19] = (byte) 180; eq("127 dan yuqori", FitPro.hr(z, t), 180);
    z = p.clone(); z[8] = 0; z[9] = 0; eq("buzuq sana", FitPro.hr(z, t), -1);
    z = p.clone(); z[12] = (byte) 0xff; eq("buzuq vaqt", FitPro.hr(z, t), -1);
    z = p.clone(); z[5] = 2; eq("qadam paketi puls emas", FitPro.hr(z, t), -1); eq("qadam tasdiqlanmaydi", FitPro.isHr(z), false);
    z = p.clone(); z[0] = (byte) 0xdc; eq("boshqa paket", FitPro.hr(z, t), -1);
    eq("qisqa", FitPro.hr(new byte[]{(byte) 0xcd}, t), -1); eq("yo'q", FitPro.hr(null, t), -1); eq("qisqa tur", FitPro.kind(new byte[2]), "?");
    for (int n = 0; n < p.length; n++) { byte[] q = java.util.Arrays.copyOf(p, n); FitPro.hr(q, t); FitPro.kind(q); }
    System.out.println("FitPro paketi: hammasi o'tdi");
  }
}
