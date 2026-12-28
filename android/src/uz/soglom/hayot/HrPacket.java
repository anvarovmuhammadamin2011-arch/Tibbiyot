package uz.soglom.hayot;

/** Bluetooth Heart Rate Measurement (0x2A37) пакети. -1: қиймат йўқ (соат тақилмаган ёки ҳали ўлчамаган). */
final class HrPacket {
  static int parse(byte[] b) {
    if (b == null || b.length < 2) return -1;
    int f = b[0]; boolean wide = (f & 1) == 1;
    if ((f & 4) != 0 && (f & 2) == 0 || wide && b.length < 3) return -1;
    int v = wide ? b[1] & 255 | (b[2] & 255) << 8 : b[1] & 255;
    return v < 30 || v > 250 ? -1 : v; // қўлда киритишдаги чегара билан бир хил
  }
}
