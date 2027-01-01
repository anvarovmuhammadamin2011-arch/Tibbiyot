package uz.soglom.hayot;

/** Версия солиштириш ва APK ҳаволаси текшируви (maket/src/texts.js билан бир хил). Android'га боғлиқ эмас. */
final class Ver {
  private static final String NAME = "\\d{1,3}(\\.\\d{1,3}){1,2}";
  private static final String URL = "https://(github\\.com/anvarovmuhammadamin2011-arch/Tibbiyot/releases/(?!.*\\.\\.)[\\w./-]{1,150}|tibbiyot-eta\\.vercel\\.app/[\\w-][\\w.-]{0,80}\\.apk)";
  static boolean url(String u) { return u != null && u.matches(URL); }
  /** Ҳамкор ошхонанинг Telegram саҳифаси */
  static boolean tg(String u) { return u != null && u.matches("https://t\\.me/[A-Za-z]\\w{4,31}"); }
  static boolean newer(String a, String b) {
    if (a == null || b == null || !a.matches(NAME) || !b.matches(NAME)) return false;
    String[] x = a.split("\\."), y = b.split("\\.");
    for (int i = 0; i < 3; i++) { int d = (i < x.length ? Integer.parseInt(x[i]) : 0) - (i < y.length ? Integer.parseInt(y[i]) : 0); if (d != 0) return d > 0; }
    return false;
  }
}
