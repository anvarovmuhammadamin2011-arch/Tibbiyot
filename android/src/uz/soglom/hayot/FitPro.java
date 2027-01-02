package uz.soglom.hayot;

import java.time.Duration;
import java.time.LocalDateTime;

/**
 * FitPro билагузуклари: стандарт пульс хизмати ўрнига UART каналида CD билан бошланадиган пакетлар.
 * Пакет: CD, узунлик-3 (2 байт), гуруҳ, 01, буйруқ, маълумот узунлиги (2 байт), маълумот. Манба: gadgetbridge.org, FitPro protocol.
 * Android'га боғлиқ эмас, синови FitProTest'да.
 */
final class FitPro {
  static final String SVC = "6e400001-b5a3-f393-e0a9-e50e24dcca9d", TX = "6e400002-b5a3-f393-e0a9-e50e24dcca9d", RX = "6e400003-b5a3-f393-e0a9-e50e24dcca9d";
  /** Билагузук эски ўлчовларини ҳам юборади. Улар «ҳозир» деб ёзилмасин */
  static final long FRESH_MIN = 10;

  static byte[] cmd(int group, int c, int... p) {
    byte[] b = new byte[8 + p.length]; int n = b.length - 3;
    b[0] = (byte) 0xCD; b[1] = (byte) (n >> 8); b[2] = (byte) n; b[3] = (byte) group; b[4] = 1; b[5] = (byte) c; b[6] = (byte) (p.length >> 8); b[7] = (byte) p.length;
    for (int i = 0; i < p.length; i++) b[8 + i] = (byte) p[i];
    return b;
  }
  static byte[] hello() { return cmd(0x12, 0x0a, 2); }
  static byte[] measure() { return cmd(0x12, 0x18, 1); }
  static byte[] time(LocalDateTime t) {
    int v = (t.getYear() - 2000) << 26 | t.getMonthValue() << 22 | t.getDayOfMonth() << 17 | t.getHour() << 12 | t.getMinute() << 6 | t.getSecond();
    return cmd(0x12, 1, v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255);
  }

  static boolean isHr(byte[] b) { return b != null && b.length >= 20 && u(b, 0) == 0xCD && u(b, 3) == 0x15 && u(b, 5) == 0x0e; }
  /** Фақат пульс тасдиқланади. Қадам ва уйқу ўқилмайди, шунинг учун тасдиқланмайди: акс ҳолда билагузук уларни юборилган деб ҳисоблаши мумкин */
  static byte[] ack(byte[] b) { int n = (u(b, 1) << 8 | u(b, 2)) + 3; return new byte[]{(byte) 0xDC, 0, 5, b[3], 1, (byte) (n >> 8), (byte) n, 1}; }

  /** -1: пульс пакети эмас, эски ўлчов ёки қиймат йўқ */
  static int hr(byte[] b, LocalDateTime now) {
    if (!isHr(b)) return -1;
    int d = u(b, 8) << 8 | u(b, 9), s = u(b, 12) << 24 | u(b, 13) << 16 | u(b, 14) << 8 | u(b, 15), v = u(b, 19);
    if (s < 0 || s >= 86400 || v < 30 || v > 250) return -1; // қўлда киритишдаги чегара билан бир хил
    try { return Math.abs(Duration.between(LocalDateTime.of((d >> 9) + 2000, d >> 5 & 15, d & 31, 0, 0).plusSeconds(s), now).toMinutes()) <= FRESH_MIN ? v : -1; }
    catch (java.time.DateTimeException e) { return -1; }
  }

  /** Ҳисобот учун фақат пакет тури ва узунлиги, қиймати эмас */
  static String kind(byte[] b) { return b == null || b.length < 6 ? "?" : String.format("%02x %02x/%02x %d", u(b, 0), u(b, 3), u(b, 5), b.length); }
  private static int u(byte[] b, int i) { return b[i] & 255; }
}
