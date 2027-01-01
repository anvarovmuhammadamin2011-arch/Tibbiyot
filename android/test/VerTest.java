package uz.soglom.hayot;

public class VerTest {
  static int bad = 0;
  static void eq(String n, boolean got, boolean want) { if (got != want) { bad++; System.out.println("XATO " + n); } else System.out.println("ok   " + n); }
  public static void main(String[] a) {
    String[][] v = {{"1.3", "1.2", "1"}, {"1.10", "1.9", "1"}, {"2.0", "1.99", "1"}, {"1.2.1", "1.2", "1"}, {"1.2", "1.2", "0"}, {"1.2.0", "1.2", "0"}, {"1.1", "1.2", "0"}, {"abc", "1.2", "0"}, {"", "1.2", "0"}, {"9999.1", "1.2", "0"}};
    for (String[] x : v) eq(x[0] + " > " + x[1], Ver.newer(x[0], x[1]), x[2].equals("1"));
    String g = "https://github.com/anvarovmuhammadamin2011-arch/Tibbiyot/releases/";
    for (String u : new String[]{g + "latest", g + "download/v1.3/soglom-hayot-1.3.apk", "https://tibbiyot-eta.vercel.app/soglom-hayot-1.3.apk"}) eq(u, Ver.url(u), true);
    eq("tg", Ver.tg("https://t.me/sinov_osh"), true); for (String u : new String[]{null, "https://t.me/", "https://t.me/a/b", "https://t.me.yomon.test/abcdef", "tg://abcdef"}) eq("tg " + u, Ver.tg(u), false);
    for (String u : new String[]{null, "", "https://yomon.test/a.apk", g + "../../../x/y/releases/a.apk", "http://tibbiyot-eta.vercel.app/a.apk", "https://tibbiyot-eta.vercel.app@yomon.test/a.apk", "https://tibbiyot-eta.vercel.app.yomon.test/a.apk", g + "a\nb", "intent://x"}) eq("rad: " + u, Ver.url(u), false);
    System.out.println(bad == 0 ? "versiya: hammasi o'tdi" : bad + " ta xato"); System.exit(bad == 0 ? 0 : 1);
  }
}
