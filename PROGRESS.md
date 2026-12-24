# Holat (2026-12-24)

| Bosqich | Backend | Web | Mobil |
|---|---|---|---|
| 0. Poydevor | tayyor | tayyor | Flutter kutilmoqda |
| 1. Dizayn va navigatsiya | — | ranglar bor, 10 ta marshrut yo'q | boshlanmagan |
| 2. Kirish va profil | tayyor | — | boshlanmagan |
| 3. Kunlik nazorat, sinxronlash | tayyor (yutuqlar mobil bilan) | — | boshlanmagan |
| 4. Sog'liq | o'lchov, savolnoma, qoidalar, PDF tayyor; hujjatlar yo'q | — | boshlanmagan |
| 5. Ovqatlanish | tayyor; kamera (Vision) yo'q, 5 ta taom | — | boshlanmagan |
| 6. Harakat, eslatma, dori | tayyor (gimnastika mobil bilan) | — | boshlanmagan |
| 7. Oila, ulashish, ovoz, yordamchi | oila, ilova ichidagi xabar, shifokor havolasi tayyor; push, TTS, yordamchi yo'q | shifokor havolasi sahifasi | boshlanmagan |
| 8. Web | xodimlar, rollar, statistika yo'q | boshlanmagan | — |
| 9. Sinov va reliz | — | — | — |

Hech bir bosqich PROMPT mezoni bo'yicha to'liq yopilmagan, chunki har birida mobil qism bor.

## Tekshirilgan
- Backend 152 ta test, haqiqiy PostgreSQL 16 da; qoplama 96%.
- Web 6 ta test, production build, brauzerda kompyuter va telefon o'lchamida ochilgan.
- Jonli server: demo kirish, sinxronlash, PDF, shifokor havolasi.
- `dev.py` baza majburan o'chirilgandan keyin ham ochiladi (tiklanish ~50 soniya).

## Tekshirilmagan
- `docker-compose.yml`, Dockerfile'lar, `Makefile`: kompyuterda Docker va make yo'q.
- `.github/workflows/ci.yml`: hali GitHub'da ishga tushmagan.
- Celery navbati Redis bilan. Vazifa funksiyasining o'zi testlangan.
- (Figma ranglari 2026-12-24 da solishtirildi, mos.)

## Keyingi ish
1. Flutter o'rnatish → mobil poydevor, dizayn tizimi, 3 til, 79 marshrut.
2. Backend 8: xodimlar (parol + TOTP), rollar, kontent yo'li, qoida tasdig'i, anonim statistika, audit.
3. Web 8: admin va shifokor ekranlari.
4. Backend qoldiqlari: tibbiy hujjatlar (MinIO), TTS normalizatori, yordamchi, mahalla reytingi.

## Egasidan kerak
1. Flutter SDK (1.79 GB) va Docker Desktop. C: diskda ~8 GB bo'sh joy bor, Android build va emulyator uchun kamlik qilishi mumkin
2. SMS provayder shartnomasi va kaliti
3. Google Play, Apple Developer akkauntlari, iOS uchun Mac
4. Firebase loyihasi
5. O'zbekistondagi server va domen
6. Vision, TTS, LLM xizmati va budjeti
7. Qoidalarni tasdiqlaydigan shifokor (DECISIONS.md, T1–T7), retsept va taom kaloriyalarini tekshiradigan mutaxassis
8. Rasmiy mahalla va poliklinika ro'yxati
9. Gimnastika animatsiya yoki videolari, huquqi bilan
10. Maxfiylik siyosati uchun yurist

## 2026-12-24: maket (hozirgi yo'nalish)
Egasi backendni to'xtatib turib, serversiz bosiladigan maket so'radi. Admin va shifokor paneli kerak emas.
- Tayyor: `maket/index.html`, 77 mobil ekran, uch til (kirill, lotin, rus), ikki marta bosib ochiladi. Manba `maket/src/`, ruscha lug'at `maket/src/ru.js`, yig'ish: `node maket/build.mjs`.
- Tekshirildi: har ekrandagi tugmalar bosib chiqildi (983 bosish, JS xatosi yo'q), hisob-kitob `shared/test_vectors` bilan mos, lotin yozuvi va 140% shrift barcha ekranda.
- Qo'shilmagan: haqiqiy kamera, mikrofon, SMS, qo'ng'iroq, Bluetooth.
- Backend, web va Flutter to'xtatilgan.
- Vercel: https://tibbiyot-eta.vercel.app (`tibbiyot` loyihasi). Faqat `maket/index.html` joylanadi. Yangilash: `node maket/build.mjs`, keyin `npx vercel@latest deploy --prod`.
