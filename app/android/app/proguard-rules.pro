# health плагини ўқилган қадам сонини Log.i билан ёзади. Тиббий қиймат логда бўлмаслиги керак.
-assumenosideeffects class android.util.Log {
    public static int v(...);
    public static int d(...);
    public static int i(...);
}
