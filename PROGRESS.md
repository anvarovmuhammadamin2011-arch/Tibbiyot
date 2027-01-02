# Holat (2026-12-25)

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
- Tayyor: `maket/index.html`, 78 ro'yxatdagi mobil ekran, uch til (kirill, lotin, rus), ikki marta bosib ochiladi. Manba `maket/src/`, ruscha lug'at `maket/src/ru.js`, yig'ish: `node maket/build.mjs`.
- Tekshirildi: har ekrandagi tugmalar bosib chiqildi (983 bosish, JS xatosi yo'q), hisob-kitob `shared/test_vectors` bilan mos, lotin yozuvi va 140% shrift barcha ekranda.
- Qo'shilmagan: Bluetooth qurilmalar.
- Backend, web va Flutter to'xtatilgan.
- Qo'shildi: holat chirog'i o'lchovga qarab o'zi yonadi; `goal`, `goaledit`, `dayresult` ekranlari (maqsad va kunlik ishlar, kkal, mashq, km, haftalik reyting).
- Qadam o'lchagich haqiqiy: `steps` ekrani telefon sensoridan sanaydi, kaloriya, km va vaqt shu o'lchovdan. Sun'iy signal bilan sinalgan, haqiqiy telefonda yurib hali tekshirilmagan.
- Qurilma ulash yashirildi (`devices`, `deviceconnect` ro'yxatda yo'q): turlari o'rganilgach qaytariladi.
- Vercel: https://tibbiyot-eta.vercel.app (`tibbiyot` loyihasi, GitHub `main` ga ulangan). Faqat `maket/index.html` joylanadi. Yangilash: `node maket/build.mjs`, commit, push.

## 2026-12-25: telefon ilovasi (APK)
- `node android/build.mjs` maketni yig'adi, qadam hisobini sinaydi va imzolangan `soglom-hayot-1.0.apk` chiqaradi. Gradle va Flutter kerak emas. APK va `android/keys/` git'ga tushmaydi.
- Ilova bo'sh boshlanadi, namuna odam faqat veb maketda. Haqiqiy ishlaydigan qismlar: fonda qadam sanash, kamera va galereya, Gemini bilan taom kaloriyasi, bildirishnomali eslatmalar, qo'ng'iroq, SMS, ulashish, PDF, ovozni matnga aylantirish, hujjat rasmlari.
- Tekshirildi: APK imzosi va tuzilishi; `android/test/` dagi soxta telefon muhitida har bir ekran va tugma uch tilda, bo'sh va to'la ma'lumot bilan, 140% shriftda.
- Tekshirilmagan: haqiqiy telefonda o'rnatish va ishlatish; Gemini'dan haqiqiy kalit bilan javob (soxta javob va xato kodlari sinalgan).
- Egasidan kerak: Gemini kaliti (ilovaning sozlamalarida kiritiladi), `android/keys/` papkasining zaxira nusxasi.

## 2026-12-26: 1.1
- Qo'shildi: videolar (29), gimnastikada haqiqiy odam bilan video, 7 kunlik reja, uyqu taxmini, 10 kasallik va belgilar bo'yicha tekshirish, 20 sabzavot, haftalik natija, shifokorga savollar, yangiliklar va bildirishnoma, admin panel (`/admin`).
- Tekshirildi: `SleepLogTest`, `StepLogTest`; `npm test` (admin API); `android/test/logic.js` (`logic()`, `states()`) va `crawl.js` uch tilda, bo'sh va to'la ma'lumot, 140% shrift; `shared/test_vectors/status.json`; admin panel `test_api/serve.mjs` da; APK imzosi 1.0 bilan bir xil.
- Tekshirilmagan: haqiqiy telefonda uyqu, video oynasi, bildirishnoma, 1.0 ustiga o'rnatish; Vercel'da Blob bilan ishlash; haqiqiy Gemini javobi. Videolar oxirigacha ko'rib chiqilmagan.
- Egasidan kerak: Blob va `ADMIN_PASSWORD` (README), shifokor ko'rigi, videolarni ko'rib chiqish.

## 2026-12-26: 1.2
- Qo'shildi: adminda matn tahrirlash (54 yozuv), shifokor belgisi, tarix va qaytarish, yangi versiya xabari.
- Tekshirildi: `npm test` (10), `VerTest`, `logic()` (64), `states()`, `crawl()`, admin sahifasi kompyuterda va 390 px kenglikda.
- Tekshirilmagan: haqiqiy telefon va haqiqiy Vercel Blob (hali ulanmagan).

## 2026-12-27: 1.3
- Qo'shildi: internetsiz taom ro'yxati 55 taga kengaytirildi, qidiruv + kategoriya + porsiya; AI tushib qolganda shu ro'yxatga o'tadi.
- Tekshirildi: logic() 78, states()/crawl() 3 tilda (yangi tarjimasiz matn yo'q, xato yo'q, 140% joyida), JVM testlar, admin sinovi oldingicha.
- Tekshirilmagan: haqiqiy telefon va haqiqiy Gemini javobi. Kaloriya qiymatlari taxminiy.

## 2026-12-27: 1.4
- Qo'shildi: AI model ro'yxatiga `gemini-flash-latest` zaxirasi — model nomi eskirsa ham kamera to'xtamaydi.
- Tekshirildi: JVM testlar, build.

## 2026-12-27: 1.5
- Qo'shildi: AI kamera endi HAMMAGA ishlaydi — kalitsiz foydalanuvchi uchun rasm `api/ai.js` (server proxy, kalit Vercel'da) orqali Gemini'ga boradi. O'z kaliti borlar hamon to'g'ridan-to'g'ri Google'ga. foodPrompt'ga o'zbek taomlari uchun kaloriya tayanchlari qo'shildi (aniqlik).
- Tuzatildi: dori eslatma tovushi — kanalga aniq tovush + tebranish, yangi kanal nomi (`reminders2`, Android eski kanal tovushini o'zgartirmaydi), eski kanal o'chiriladi. `meds` ekraniga batareya cheklovini olish qatori (Samsungда o'z vaqtida kelishi uchun).
- Maxfiylik: rozilik va maxfiylik matnlari halol yangilandi — kalitsiz holatда rasm serverimiz orqali o'tishi, lekin saqlanmasligi aytiladi.
- Tekshirildi: logic() 78, crawl() 3 tilda (tarjimasiz matn yo'q, xato/toshish yo'q), rozilik varaqlari tarjimasi, AI oqimi mock bilan uchма-uch, JVM testlar, imzo o'zgarmagan.
- Tekshirilmagan (FAQAT telefonда): dori eslatma tovushi real qurilmada; server proxy orqali haqiqiy Gemini javobi (Vercel'да `GEMINI_API_KEY` qo'yilgach).
- Egasidan kerak: Vercel'ga `GEMINI_API_KEY` (bepul kalit — xarajatsiz), telefonда eslatma tovushini sinash.

## 2026-12-27: Web = to'liq ilova (PWA)
- Qo'shildi: tibbiyot-eta.vercel.app endi o'rnatiladigan ilova (PWA). `maket/manifest.webmanifest` (standalone, yashil tema, `icon.svg`), `maket/sw.js` (service worker — ilova qobig'i keshlanadi, internetsiz ochiladi; `/api/` va `/admin` hech qachon keshlanmaydi).
- Qo'shildi: AI kamera endi WEB'da ham ishlaydi. Brauzerда WebView to'sig'i yo'q, shuning uchun `aiSend` web'da to'g'ridan-to'g'ri `fetch('/api/ai')` (same-origin proxy) qiladi; APK'da hamon `N.ai` (Java). `aiReady()` web'da (https) rost — "qo'lda kiritish"dagi "AI bilan hisoblash" tugmasi ham web'da chiqadi.
- Qo'shildi: standalone yoki telefon ekranida (<760px) `<body class="app">` — yon panel va soxta status bar yo'q, toza ilova ko'rinishi. Keng ekranда namoyish uchun telefon ramkаsi qoladi. APK'ga ta'sir yo'q (`!window.Native`), APK o'zi build'да `class="app"` oladi.
- Tekshirildi (lokal): build OK, logic() 78, crawl() 3 tilда toza (tarjimasiz/xato yo'q), SW skripti ishga tushadi.
- Tekshirilmagan (deploy'dan keyin): jonli saytда manifest/SW/app-mode, web AI haqiqiy Gemini javobi, telefonга o'rnatish.

## 2026-12-28: 1.6 — AI taom natijasini ovozда tushuntirish
- Qo'shildi: AI kamera/qo'lda taom natija ekranига (`scanresult`) «Овозли тушунтириш» tugmasi. Natijani tabiiy jumlага aylantirib ovozда o'qiydi: «Таомингизда тахминан N ккал. <taom>, <N> грамм. AI ишончи …». Mavjud `say()` dvigateli ishlatiladi (APK→Android TTS, web→`speechSynthesis`), til o'zi tanlanadi. Raqobatchi (Mediik) «AI ovozда tushuntiradi» deb sotayotgan narsа — bizда endi bor, qurilmasiz/bepul.
- Hom. holatда kaloriya o'qilmaydi (ekrandagidek), faqat taomlar sanaladi.
- Tekshirildi (lokal, APP-mock): build OK, logic() 78, crawl() 3 tilда toza; `scanresult` tugmasi 3 tilда to'g'ri («Овозли тушунтириш / Ovozli tushuntirish / Голосовое объяснение»); `readScan()` xatosiz; ovozли jumla 3 tilда to'g'ri yig'iladi.
- Tekshirilmagan (FAQAT telefon/brauzer): ovoz haqiqatda chiqishi — qurilmada o'zbek/turk/rus TTS ovozi o'rnatilган bo'lsagina ishlaydi (yo'q bo'lsa «овоз ўрнатилмаган» xabari chiqadi). Ko'p Android telefonда rus/ingliz TTS bor, o'zbekcha kam — o'zbekча matnни rus ovozi talaffuz qiladi (tushunarli, lekin ideal emas).
- Chiqarildi: APK 1.6 (versionCode 7) yig'ildi, imzo o'zgarmagan, GitHub Release `v1.6` ga APK yuklandi.

## 2026-12-28: Soat bilan ishlash — qo'lda yurak urishi (puls)
- Sabab: foydalanuvchi smartwatch'ini (Amazfit/Mi Band turi) ilovaga ulamoqchi edi. Bunday bandlar Android emas — ilova o'rnatib bo'lmaydi. Kelishilган yo'l: «avval yengil (qo'lda), keyin Health Connect».
- Qo'shildi: yangi `hr` o'lchov turi + `hrentry`/`hr` ekranlari. Foydalanuvchi istalган soat/pulsometr ko'rsatган yurak urishini qo'lda kiritadi; `hr` ekranida oxirgi qiymat + 7 kunlik grafik. Salomatlik xaritasiga va «ko'rsatkich qo'shish» ro'yxatiga puls qatori. Ovozli yordamchi «yurak urishim 72» ni `hrentry` ga yo'naltiradi (raqamни oldindan to'ldiradi).
- Tibbiy chegara: puls uchun **svetofor bahosi berilmaydi** (tekshirilган chegара yo'q, o'ylab topilmaydi). Faqat qayd + grafik + «shifokor bilan muhokama qiling» izohi. Puls umumiy `history` ro'yxatидан chiqarilган (baho tizimiga tegmaydi), hisobotда ham yo'q.
- Tekshirildi (lokal): build OK, logic() 78, crawl() 3 tilда toza; puls kiritish→saqlash→grafik, uch til (Юрак уриши/Yurak urishi/Пульс), ovozli yo'naltirish, tarixdan chiqarilganи — hammasi ishlaydi.
- Hali qilinmagan: 2-bosqich — Health Connect orqали avtomat o'qish (Kotlin/AndroidX kerak, APK kattalashadi — alohida ko'rib chiqiladi). APK hali 1.7 qilib yig'ilmagan (kerak bo'lса oson).

## 2026-12-28: Flutter ilova (`app/`), 1-bosqich
- Tayyor: tanishuv, «Саломатлик» tabining hamma ekrani, profil, poliklinika va 103, hujjatlar, PDF va matnli hisobot, uch til. Qolgan bo'limlar «кўчириляпти» ekrani.
- Yangi: Health Connect'dan puls, qadam, uyqu o'qish (`lib/hc.dart`, `lib/watch.dart`). Faqat o'qiydi, kunlik xulosa saqlanadi, 90 kundan eskisi o'chadi.
- Testlar: tibbiy qoidalar `shared/test_vectors` bilan, lotin va ruscha tarjima veb bilan harfma-harf, har ekran 3 tilda, 320 px va 1.6 karra shriftda.
- Tekshirilmagan: haqiqiy telefonda ishga tushirish va haqiqiy Health Connect (testlarda soxta manba). Reliz imzosi hali ulanmagan.
- Qo'shildi (0.2): «Bluetooth текшируви» ekrani (`lib/ble.dart`): soat standart Heart Rate xizmatini (0x180D) berish-bermasligini tekshiradi, jonli pulsni ko'rsatadi. Faqat tekshiruv, qiymat saqlanmaydi. Soxta manba bilan testlangan, haqiqiy soatda TEKSHIRILMAGAN.
- Foydalanuvchi xabari (2026-12-28): o'z soatida tekshiruv ekranida puls raqami chiqdi, demak soat 0x180D ni beradi.
- Qo'shildi (0.3): soatni eslab qolish va Bluetooth'dan avtomat puls (`lib/link.dart`): ilova ochilganda ulanadi, 30 soniyada bir saqlaydi, uzilsa qayta ulanadi, ilova yopilganda to'xtaydi. Avtomat ulanish va saqlash haqiqiy soatda TEKSHIRILMAGAN.

## 2026-12-28: APK 1.8, hamma bo'lim va soat pulsi bitta ilovada
- Sabab: egasi hamma qismi (kaloriya ham) ishlaydigan eng yangi APK so'radi. Flutter ilovada ovqat bo'limi hali yo'q, shuning uchun Bluetooth pulsi to'liq ilovaga qo'shildi: `Heart.java`, `HrPacket.java`, `maket/src/ble.js`, `ble` ekrani.
- Tekshirildi: jonli `/api/ai` haqiqiy Gemini javobini qaytardi (matn va rasm bilan); `bleTest()` 33, `logic()`, `states()`, `crawl()` uch tilda; JVM testlar; imzo o'zgarmagan.
- Egasi telefonda sinadi (2026-12-28): taom surati bilan kaloriya chiqdi, soat ulandi. Tekshirilmagan: uzoq vaqt ulanib turish, boshqa soat modellari, bildirishnoma, qadam va ovoz 1.8 da.
- `maket/build.mjs` endi JS sintaksisini tekshiradi: xato bo'lsa APK yig'ilmaydi.

## 2026-12-28: APK 1.9, ovozli yordamchi haqiqiy Gemini bilan
- `maket/src/chat.js`: bir marta rozilik so'raladi, keyin erkin savollarga Gemini javob beradi. Ovozli savol javobi ovozda o'qiladi.
- Telefonda qoladi va yuborilmaydi: xavfli belgi, dori, tashxis savollari va raqamli o'lchovlar. Ilova ism, o'lchov va hujjatni so'rovga qo'shmaydi.
- «Ўз Gemini’мни улаш»: har kim o'z bepul kalitini nusxadan bir tugma bilan ulaydi; kalit JavaScript'ga berilmaydi.
- Tekshirildi: `chatTest()`, haqiqiy Gemini `node android/test/chat-live.mjs` (server orqali). Tekshirilmagan: telefonda mikrofon, ovoz chiqarib o'qish va haqiqiy shaxsiy kalit.

## 2026-12-28: APK 2.0, Google orqali kirish
- `api/google.js`, `GAuth.java`, `maket/src/google.js`: kirish telefon brauzerida, ilova va veb uchun bitta server yo'li. Kirgan odamga AI'da alohida kunlik chek (100).
- Server sozlanmaguncha tugma ko'rinmaydi, qolgan hammasi avvalgidek ishlaydi.
- Yoqish uchun: Google Cloud'da Web client (redirect `https://tibbiyot-eta.vercel.app/api/google`), Vercel'da `GOOGLE_CLIENT_ID` va `GOOGLE_CLIENT_SECRET`, keyin push.
- Tekshirildi: `test_api/google.test.js`, soxta Google bilan veb aylanish, `chatTest()`. Tekshirilmagan: haqiqiy Google hisobi va telefonda brauzerdan ilovaga qaytish.

## 2026-12-28: Telegram sotuv boti
- `api/bot.js` (vebxuk), `maket/src/buyurtma.*` (buyurtma formasi, mini-ilova), `bot/ulash.mjs` (sotuvchi ID'sini topadi). Mijoz: mahsulotlar, buyurtma, ilova fayli, savol, «sotuv boshlansa xabar bering». Sotuvchi: rasm yuborib mahsulot qo'shish, buyurtma holati, javob yozish, `/shart`, `/hisobot`, `/xabar`.
- Yoqish: `node bot/ulash.mjs`, Vercel'da `TELEGRAM_BOT_TOKEN` va `TELEGRAM_ADMIN_ID`, Vercel Blob ombori, push, keyin `https://tibbiyot-eta.vercel.app/api/bot?setup`.
- Tekshirildi: `test_api/bot.test.js` (soxta Telegram), forma brauzerda (`admin-test`). Tekshirilmagan: haqiqiy bot, Telegram ichida ochilgan forma va raqam olish tugmasi.
- 2026-12-28 da saytdagi `/api/content` 503 qaytardi: Blob hali ulanmagan ko'rinadi. Admin panel ham shuni kutadi.

## 2026-12-28: reklama video
- `reklama/`: `shots.mjs` (ekranlar), `ovoz.py` yoki `eleven.py` (diktor), `music.py`, `render.mjs`. Hozirgi ovoz sun'iy (edge-tts), ElevenLabs ovozi egasining kalitini kutmoqda.

## 2026-12-28: bot kompyuterda
- `bot/yurgiz.cmd` yoki `node bot/local.mjs`: Vercel va Blob'siz ishlaydi. Token va sotuvchi ID `bot/.env` da, katalog va hisob `bot/malumot/` da, ikkalasi git'ga tushmaydi. Buyurtma formasi o'rniga chatda savol-javob (`bot/chat.mjs`).
- Kompyuter yoki oyna yopilsa bot to'xtaydi. Saytga ulangan bot bilan bir vaqtda ishlamaydi: local ishga tushsa vebxuk uziladi, saytga qaytarish `/api/bot?setup`.
- Tekshirildi: `test_api/local.test.js` (soxta Telegram, alohida jarayon). Haqiqiy bot egasi tokenni qo'ygach sinaladi.

## 2026-12-29: APK 2.1, Google bilan kirsa Gemini o'zi yoqiladi
- `maket/src/google.js`: rozilik va kirish bitta oynada, ilova va vebda bir xil.
- Tekshirildi: `chatTest()`, `logic()`, `crawl()` uch tilda, soxta Google bilan vebda to'liq qaytish, `npm test`, APK imzosi o'zgarmagan. Tekshirilmagan: haqiqiy Google hisobi va telefon.
- Jonli saytda yoqildi (Google Cloud «Gemini Project», `/maxfiylik` sahifasi). Egasi haqiqiy hisobi bilan kirdi va Gemini yoqildi. Qolgani: chatga yozilgan eski Secret'ni almashtirish, telefonda sinash.

## 2026-12-29: APK 2.2, AI suhbat ekrani soddalashtirildi
- `screens2.js`, `chat.js`, `style.css`: bo'sh suhbatda salom va 4 ta taklif, boshlangach faqat xabarlar. Yozuv, mikrofon va yuborish bitta qatorda; tozalash yuqorida. Holat bitta qatorda («Gemini yoqilgan»), ogohlantirish yozuv ostida.
- Javob kelayotganda yozilgan matn yo'qolmaydi (`T.cq`), klaviatura ochilganda pastki menyu yashirinadi.
- Tekshirildi: `chatTest()`, `logic()`, `crawl()` uch tilda, `npm test`, APK imzosi. Tekshirilmagan: haqiqiy telefon va klaviatura.

## 2026-12-29: APK 2.3, suhbat ChatGPT/Claude uslubida
- `screens2.js`, `chat.js`, `style.css`: suhbat to'liq ekranda (pastki menyusiz), AI javobi pufaksiz va so'zma-so'z ochiladi, javob ostida nusxa olish, eshitish, qayta javob. Yozuv maydoni ko'p qatorli (1000 belgi), «+» menyusi, to'xtatish tugmasi.
- Suhbatlar tarixi `S.chats` da, faqat qurilmada, ko'pi bilan 30 ta. Yangi suhbat, eskisini ochish, o'chirish va qaytarish bor.
- Bosh sahifa tepasida «AI'ga o'tish»; pastdagi «Ovozli yordamchi» tugmasi olindi (mikrofon suhbat ichida).
- Tekshirildi: `chatTest()` 130, `logic()` 78, `crawl()` uch tilda, `npm test`. Tekshirilmagan: haqiqiy telefon.

## 2026-12-30: APK 2.4, kaloriya hisobi, haftalik menyu, parhez stollari, dori kurslari, tungi rejim
- `screens4.js` (yangi): kunlik kaloriya. Tana sarfi Mifflin–St Jeor × 1.2, harakat qadam va mashqdan, MET 2024 Compendium. Kun oxirida «necha kkal ortdi» va uni yoqadigan mashqlar. Homiladorlik, xavfli o'lchov, kam vazn va yotoq stollarida mashq taklif qilinmaydi.
- Haftalik menyu dushanba–yakshanba, `shared/menu/menu.json`: 20 taom, 16 meva, 11 sabzavot, kaloriya USDA FoodData Central'dan. «Yedim» kunlik hisobga yoziladi. Rasmlar `maket/img/` (47 ta, Wikimedia Commons, mualliflar ilova ichida), ba'zilari taomga faqat yaqin.
- Parhez stollari 1–15, foydalanuvchi shifokor aytganini tanlaydi, menyu shunga moslanadi. Matn va menyu QORALAMA: shifokor yoki dietolog tekshirmagan.
- Dori kursi 7/15/30 kun, istalgan son yoki doimiy, kuniga 1–4 mahal. Android'da `When.java` boshlanish va tugash sanasini hisobga oladi.
- AI kamera: javob bermagan model kutib o'tirilmaydi, keyingisi parallel so'raladi; kamera ruxsati yo'q bo'lsa sozlamani ochadigan tugma bor.
- Admin: fasl bo'yicha tayyor xabarlar (CDC va JSST manbalari bilan). Telefon har 2 soatda tekshiradi, 22:00–08:00 da bezovta qilmaydi.
- Yo'riqnoma (7 qadam, birinchi kirishda) va tungi rejim.
- Tekshirildi: `planTest()` 82, `chatTest()` 132, `logic()` 78, `crawl()` uch tilda, `states('ru')`, `npm test` 23, `WhenTest`, APK imzosi. Tekshirilmagan: haqiqiy telefon (bildirishnoma, kamera, tungi rejim).
- Admin xabarlari jonli saytda ishlashi uchun hali Vercel Blob va `ADMIN_PASSWORD` ulanmagan (`/api/content` 503).

## 2026-12-30: APK 2.5, sodda ko'rinish (30+ foydalanuvchilar uchun)
- Har bo'limda faqat 3–4 asosiy narsa, qolgani «Yana ko'rsatish» ortida (`more()` in `core.js`). Hech qaysi imkoniyat o'chirilmagan.
- Bosh sahifa: AI, kaloriya bitta gap bilan, «Bugungi 4 ish» (o'ng tomonda katta belgi) va bugungi dori. Kichik yozuvlar bir pog'ona yiriklashdi.
- «Glyukoza» o'rniga «Qand», «Qon bosimi» o'rniga «Bosim» (Salomatlik sahifasida). Yo'riqnoma 7 qadam emas, 4 qadam. Ro'yxatdan o'tishda viloyat va mahalla so'ralmaydi (hech qayerda ishlatilmas edi).
- Tungi rejim tugmasi endi faqat Profilda.
- Tekshirildi: `planTest()` 83, `chatTest()` 132, `logic()` 78, `crawl()` uch tilda, `npm test`, APK imzosi. Tekshirilmagan: haqiqiy telefon.

## 2026-12-30: APK 2.6, dori vaqti bildirishnomasi
- Dori uchun alohida kanal (`meds1`) va budilnik turi (`setAlarmClock`), batareya tejalganda kechikmasligi uchun. Oddiy eslatmalar avvalgidek.
- Bildirishnomada «Ichdim» va «10 daqiqadan keyin». Hech narsa bosilmasa, 15 daqiqadan keyin yana bir marta keladi. «Ichdim» ilovadagi jurnalga yoziladi (`medSync`).
- Telefon o'chiq bo'lgan bo'lsa, 3 soatgacha kechikkan dori yongandan keyin aytiladi, undan eskisi aytilmaydi. Har dori vaqti bir marta (`shown`).
- Ruxsat o'chiq bo'lsa, bosh sahifa va dori sahifasi ogohlantiradi. 10 soniyalik sinov tugmasi bor. Dori nomi qulflangan ekranda ko'rinmaydi.
- Tekshirildi: `Reminders.java` mantig'i soxta soat va soxta Android sinflari bilan kompyuterda, `planTest()` 96, `chatTest()` 132, `logic()` 78, `crawl()` uch tilda, `npm test`, APK imzosi. Tekshirilmagan: haqiqiy telefon.

## 2026-12-30: APK 2.7, dori eslatmasi, AI ovozi, haqiqiy video va rasmlar
- Dori: joriy daqiqaga (yoki 10 daqiqagacha oldinga) qo'yilgan vaqt endi o'tkazib yuborilmaydi, darhol keladi. Xabar budilnik ovozida chalinadi. Dori sahifasida keyingi xabar vaqti, batareya cheklovi va budilnik ovozi haqida ogohlantirish bor.
- AI ovozi: Gemini TTS (`/api/ai?model=voice`), kelmasa telefon ovozi o'qiydi. Matn logga yozilmaydi, rozilik berilmasa yuborilmaydi.
- Mashqlar: YouTube'dagi ko'p ko'rilgan 22 ta video, ko'rishlar soni 2026-12-30 holatida.
- Chizmalar o'rniga erkin litsenziyali haqiqiy rasmlar; mualliflar «Rasmlar» sahifasida. Bug'da sabzi va duxovkada karam uchun tayyor taom rasmi topilmadi, mahsulotning o'zi turibdi.
- Tekshirilgan: brauzerda 114 + 137 + 78 ta sinov, 3 tilda 577 tadan ekran, `npm test` 24, eslatma jadvali JVM'da.
- Tekshirilmagan: haqiqiy telefonda dori xabari; haqiqiy Gemini ovozi (server yangilangandan keyin).

## 2026-12-30: APK 2.8, saytda dori xabari, video ilova ichida, avtomatik saralash
- Sayt (brauzer) dori vaqtini endi o'zi tekshiradi: sayt ochiq bo'lsa oyna, tovush va brauzer bildirishnomasi chiqadi. Sayt yopiq bo'lsa kelmaydi (server va jadval kerak bo'lardi); yopiq holatda faqat APK ishlaydi.
- APK: bildirishnomaga ruxsat berilmagan paytda dori «aytildi» deb belgilanib qolardi; endi ruxsat berilgach darhol keladi.
- Video ilova ichida darhol boshlanadi, «YouTube'da ochish» tugmasi olib tashlandi; ostida keyingi videolar. Pleyerning o'zidagi YouTube havolasi qoldi, APK'da avval so'raladi.
- Videolar yosh, TVI, oxirgi o'lchovlar va shifokor buyurgan stol bo'yicha o'zi saralanadi (`vidMe`).
- Skanerdagi va «Likopcha qoidasi»dagi chizma o'rnida haqiqiy foto.
- Sinovlar: 124 + 137 + 78, sayt uchun 15 ta (`android/test/web.js`), 3 tilda 573 tadan ekran, eslatma jadvali JVM'da. Haqiqiy brauzer bildirishnomasi va telefon sinalmagan.

## 2026-12-30: APK 2.9, ilova yopiq va offline bo'lganda ham dori xabari, to'liq ekranli video, almashadigan rasmlar

- **Dori soqchisi** (`MedService`): kursda dori bo'lsa, doimiy kichik bildirishnoma bilan turadi («Дори эслатмаси ёқилган • Кейингиси: 20:00», dori nomi ko'rsatilmaydi). Xabarni budilnik chiqaradi, soqchi har daqiqada o'tib ketmaganini tekshiradi. Ilova ro'yxatdan surib tashlansa, 3 soniyadan keyin qayta uyg'onadi. Zaxira: `MedJob`, taxminan har 15 daqiqada budilniklarni qayta qo'yadi. Hammasi telefon ichida, internet kerak emas.
- Dorilar sahifasida telefon markasiga mos ko'rsatma va sozlamani ochadigan tugma (Samsung, Xiaomi, Huawei/Honor, Oppo/Vivo/Tecno). Xabar 12 daqiqadan ko'p kechiksa, ilova buni aytadi.
- Cheklov: sozlamalardan «Majburiy to'xtatish» bosilsa, Android ilova qayta ochilguncha hech qanday xabarni o'tkazmaydi. Yopiq saytga xabar kelmaydi, bu faqat APK'da ishlaydi.
- Video butun ekranda ochiladi: APK'da yotiq holatda, saytda butun oyna.
- AI skaneri, retsept va likopcha sahifalarida haqiqiy fotolar har 3,5 soniyada almashadi. Harakat o'chirilgan bo'lsa, silliq o'tishsiz almashadi.
- 77 rasmdan 70 tasi 960×640 da (28 tasi 2.9 da, 42 tasi 2.9.1 da); Flickr'dan olingan 7 tasi (chalop, moshxo'rda va b.) hali 480×320 (manba va mualliflar: `shared/menu/photos.json`).
- Sinalmagan: haqiqiy telefonda yopiq holat, ishlab chiqaruvchi sozlama oynalari.

## 2026-12-30: APK 2.10, telefondagi singan rasmlar, toza kamera, poliklinika ko'rigi

- **Xato (2.4–2.9.1 APK'larida):** telefonda rasmlar ochilmagan. aapt2 Windows'da ichki papkani `assets/img\osh.webp` deb yozgan, Android esa `assets/img/osh.webp` ni qidiradi. Brauzer sinovlari buni ko'rsatmagan, chunki ular APK ichini emas, papkani o'qiydi. Endi rasmlar `jar` bilan qo'shiladi va `android/build.mjs` APK ichidagi yo'llarni tekshirib, xato bo'lsa to'xtaydi.
- AI skaneri: kamera yonganda namuna taom rasmi yashirinadi.
- **Poliklinika ko'rigi** (`kor`, `koradd`): shifokor yoki tahlil, sana, vaqt, izoh, takror (faqat shifokor aytgan bo'lsa). Eslatma bir kun oldin 18:00 da va ko'rik kuni 2 soat oldin, dori xabari bilan bir yo'ldan o'tadi (yopiq va offline holat). «Кўрикка бордим» tarixga yozadi va keyingi sanani qo'yadi. Eski «Шифокор қабули» oynasi shu sahifaga ko'chdi.
- Ko'rikka 36 soatdan ko'p qolsa, doimiy bildirishnoma turmaydi, budilnik esa qo'yilgan bo'ladi.
- **Kechqurun yurish:** 5 000 qadam (yoki shaxsiy maqsad kamroq bo'lsa, o'sha) yurilmagan bo'lsa, 18:00 dan 21:00 gacha har soatda «yuring» xabari. Homiladorlik, stenokardiya belgisi yoki shoshilinch holatda yuborilmaydi. Vaqti va yoqilishi «Эслатмалар» sahifasida.
- Sinovlar: rejalar, suhbat, mantiq, sayt, 3 tildagi ekranlar, eslatma jadvali JVM'da. Haqiqiy telefonda sinalmagan.

## 2027-01-01: APK 2.11 va 2.12, sabzavot rasmlari, dori bosh sahifada, tayyor sog'lom ovqat bo'limi

- 2.12: AI skaneridan namuna taom rasmi butunlay olib tashlandi, kamera yoqilguncha faqat kamera belgisi turadi.
- 2.13: skaner ramkasida taom rasmlari aylanadi, «Камерани ёқиш» bosilganda yo'qoladi. APK'da ham kamera endi shu tugma bilan yoqiladi.
- 2.15: «Ликопча қоидаси» sahifasida har bo'limning mahsulotlari rasmi va nomi bilan (oqsil: mosh, loviya, yasmiq, tuxum, tovuq, baliq, mol go'shti). 6 ta yangi foto, Wikimedia Commons.
- 20 sabzavotning har birida o'z fotosi bor (9 tasi yangi, Wikimedia Commons): sabzavotlar, mavsumiy mahsulotlar va «Уйда нима бор?» sahifalarida.
- **Dori bosh sahifada:** AI tugmasidan keyin birinchi turadi. Vaqti kelgan dori «Ичдим» tugmasi bilan shu yerda belgilanadi, keyingisi vaqti bilan ko'rinadi. Dori kiritilmagan bo'lsa, qo'shish taklif qilinadi.
- **Tayyor sog'lom ovqat** (`pp`): hamkor oshxonalar ro'yxati. Admin sahifasidagi «Oshxonalar» bo'limidan qo'shiladi (nomi, matni, hududi, telefon, Telegram). Buyurtma va to'lov oshxona bilan bevosita, ilova foydalanuvchi ma'lumotini bermaydi. Hozir ro'yxat bo'sh, shartnoma yo'q. Admin saqlashi uchun Vercel Blob va `ADMIN_PASSWORD` kerak.

## 2027-01-02: APK 2.16–2.17, FitPro2 braslet

- Foydalanuvchi FitPro2 ilovasi bilan ishlaydigan ekransiz braslet oldi. Brasletning qaysi Bluetooth xizmatlari borligi hali noma'lum.
- «Соатни улаш» endi ikki yo'lni biladi: standart puls xizmati (0x180D) va FitPro kanali (`FitPro.java`, paketlar Gadgetbridge hujjatidan). FitPro'da o'lchashni ilova o'zi har 45 soniyada boshlaydi, 10 daqiqadan eski o'lchovlar yozilmaydi.
- Ulangandan keyin xizmatlar ro'yxatini nusxalash mumkin: unda faqat xizmat kodlari va paket turlari bor, puls va manzil yo'q.
- Qadam va uyqu brasletdan o'qilmaydi. Haqiqiy brasletda sinalmagan, paket o'qilishi hujjatdagi haqiqiy namuna bilan tekshirilgan (`FitProTest`).
