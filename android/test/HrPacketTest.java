package uz.soglom.hayot;

public class HrPacketTest {
  static int bad = 0;
  static void eq(String n, int want, int... p) { byte[] b = new byte[p.length]; for (int i = 0; i < p.length; i++) b[i] = (byte) p[i]; int g = HrPacket.parse(b); if (g != want) { bad++; System.out.println("XATO " + n + ": " + g); } else System.out.println("ok   " + n); }
  public static void main(String[] a) {
    eq("8 bit", 72, 0, 72); eq("8 bit, 127 dan katta", 180, 0, 180); eq("16 bit", 72, 1, 72, 0); eq("aloqa bor", 80, 6, 80); eq("aloqa yo'q", -1, 4, 80);
    eq("RR bilan", 65, 16, 65, 32, 3); eq("bo'sh", -1); eq("qisqa", -1, 0); eq("qisqa 16 bit", -1, 1, 72); eq("nol", -1, 0, 0); eq("300", -1, 1, 0x2C, 1);
    System.out.println(bad == 0 ? "puls paketi: hammasi o'tdi" : bad + " ta xato"); System.exit(bad == 0 ? 0 : 1);
  }
}
