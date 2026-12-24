package uz.soglom.hayot;

import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

/** AI калити телефоннинг Android Keystore'и билан шифрланиб сақланади. JavaScript уни ўқий олмайди. */
final class Secret {
  private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("secret", Context.MODE_PRIVATE); }
  private static SecretKey key() throws Exception {
    KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
    if (ks.containsAlias("ai")) return (SecretKey) ks.getKey("ai", null);
    KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
    g.init(new KeyGenParameterSpec.Builder("ai", KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
    return g.generateKey();
  }
  static boolean set(Context c, String v) {
    if (v.isEmpty()) { prefs(c).edit().clear().apply(); return true; }
    try {
      Cipher x = Cipher.getInstance("AES/GCM/NoPadding"); x.init(Cipher.ENCRYPT_MODE, key());
      prefs(c).edit().putString("iv", Base64.encodeToString(x.getIV(), Base64.NO_WRAP)).putString("v", Base64.encodeToString(x.doFinal(v.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP)).apply();
      return true;
    } catch (Exception e) { return false; }
  }
  static boolean has(Context c) { return prefs(c).contains("v"); }
  static String get(Context c) {
    try {
      Cipher x = Cipher.getInstance("AES/GCM/NoPadding"); x.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(prefs(c).getString("iv", ""), 0)));
      return new String(x.doFinal(Base64.decode(prefs(c).getString("v", ""), 0)), StandardCharsets.UTF_8);
    } catch (Exception e) { return null; }
  }
}
