# Qarorlar

## Shifokor tasdiqlashi kerak
Quyidagilar PROMPT.md yoki TZ'da yo'q yoki noaniq. Hammasi `shared/medical_rules/1.0.0.json` da `draft`.

| № | Masala | Hozirgi holat |
|---|---|---|
| T1 | Homiladorlikda glyukoza va bosim | PROMPT faqat ТВИ, bel, vazn va kaloriyani o'chiradi. Glyukoza va bosim oddiy chegara bilan baholanadi, homiladorlikda esa chegaralar boshqacha bo'lishi mumkin |
| T2 | Glyukoza < 3.0 | «Shoshilinch» deb belgilandi (103 birinchi turishi uchun), chunki matnning o'zi 103 ni aytadi |
| T3 | Bosim kiritish chegarasi | Yuqori 50–300, pastki 30–200, puls 20–250. PROMPT'da berilmagan |
| T4 | Past bosim matni | «Босим меъёрдан паст, шифокорга кўрининг» |
| T5 | Qizil bosim matni | TZ'dagi «Гипертония хавфи!» o'rniga «Босим меъёрдан юқори, шифокорга кўрининг»: kasallik nomi aytilmasin |
| T6 | Bel aylanasi matni | Sariq va qizil uchun bitta matn: «Бел айланаси меъёрдан юқори, шифокорга кўрининг» |
| T7 | Savolnoma ballari | PROMPT 5.6 dagi draft ballar. Yashil natija matni ham yozildi: «Ҳафталик кузатувни давом эттиринг» |

## PROMPT va TZ farqi (PROMPT ustun)
- Yurish daqiqasi: jadval emas, `ккал / 5` formulasi.
- ТВИ < 18.5 sariq (TZ'da yashil edi). Past qand va past bosim zonalari qo'shildi.
- Google Fit o'rniga Health Connect. Reklamasiz YouTube o'rniga o'z serverdagi video.
- TZ'dagi «Фарзандларга хабарнома юборилади» matndan olindi: xabar faqat rozilik bilan ketadi.

## Texnik
- **Flutter hali o'rnatilmagan** (2026-12-24, egasining qarori). Tekshirib bo'lmaydigan Dart kodi yozilmadi.
- Docker yo'q joyda `backend/dev.py` pgserver paketi orqali haqiqiy PostgreSQL 16 ni ishga tushiradi.
- `health_metrics` da `bmi` turi yo'q: ТВИ vazndan hisoblanadi. Vazn yozuvida o'sha paytdagi bo'y `val_secondary` da saqlanadi, shuning uchun bo'y keyin tahrirlansa ham eski status o'zgarmaydi.
- `daily_checklist` da `water_glasses` va `sleep_hours` yo'q: suv `water_events` dan, uyqu `sleep_logs` dan olinadi.
- `users.deleted_at` yo'q: akkaunt SMS kod bilan tasdiqlangach darhol va butunlay o'chadi (talab: 30 kun ichida).
- Suv chegarasida stakan soni pastga yaxlitlanadi, chegaradan oshmasin.
- Tahrir qilingan o'lchov o'zining dastlabki qoida versiyasi bilan qayta baholanadi. Faqat izoh o'zgarsa, status tegilmaydi.
- Sinxronlashda foydalanuvchi qatori qulflanadi: kursor parallel yozuvlarni o'tkazib yubormaydi.
- Kunlik belgilar maydonma-maydon birlashadi: ikki qurilma turli qadamni belgilasa, ikkalasi ham qoladi.
- OTP: PROMPT limitlariga qo'shimcha kuniga 10 ta SMS, qayta yuborish 60 soniya, IP bo'yicha soatiga 30 ta.
- Refresh token almashgach eskisi 30 soniya qabul qilinadi (tarmoq uzilganda foydalanuvchi chiqib ketmasin). Undan keyin ishlatilsa, seans yopiladi.
- MinIO hujjatlar bo'limi bilan qo'shiladi, hozir uni ishlatadigan kod yo'q.
- TypeScript 5 da qotirildi: `openapi-typescript` 7-versiyasi TypeScript 7 bilan ishlamadi.
- Odatlar ro'yxatidan faqat «оқ нон» TZ'dan, qolgan 3 tasi PROMPT'dagi amallardan tuzildi.

## 5–7-bosqich qarorlari
- **24 ta retsept va mavsum taqvimi loyiha jamoasi yozgan qoralama**, manbadan olinmagan. Dev'da `draft` belgisi bilan ko'rinadi, prod'da nashr qilinmaguncha chiqmaydi. Mutaxassis tekshirishi shart.
- Taomlar ro'yxatida faqat TZ'dagi 5 ta taom bor. Qolgan 30–40 tasining kaloriyasi uchun ishonchli manba kerak, raqam o'ylab topilmadi. Boshqa taomni qo'lda yozish mumkin, kaloriyasi noma'lum bo'lsa qadam hisoblanmaydi.
- Taomlar bazada emas, `shared/foods/foods.json` da: mobil ilova ham shu faylni oflayn ishlatadi.
- Homiladorlikda ovqatning kaloriya, qadam va daqiqa bahosi yozilmaydi.
- Xarid ro'yxati ID'si (foydalanuvchi, hafta, mahsulot) dan hosil bo'ladi: qayta yaratish dublikat ochmaydi, belgilangan va o'chirilgan mahsulot holati saqlanadi.
- Oilada nima ko'rinishini faqat ma'lumot egasi tanlaydi. «Hujjat» ruxsati hujjatlar bo'limi bilan qo'shiladi.
- Taklif qilingan raqam ilovada bor-yo'qligi taklif qiluvchiga bildirilmaydi. Taklif 7 kun amal qiladi.
- «Oila» roziligi bekor qilinsa, bog'lanishlar butunlay yopiladi. Qayta rozilik ularni tiriltirmaydi, yangi taklif kerak.
- `family_links` da `emergency_contact_phone` yo'q: raqam bog'langan odamning profilidan olinadi.
- Qizil signal xabarida tibbiy qiymat yo'q, faqat vaqt bor. Hozircha xabar ilova ichida ko'rinadi, push Firebase'ni kutmoqda.
- Shifokor havolasi `/shared#<token>` ko'rinishida: `#` dan keyingi qism serverga yuborilmaydi. Havola ochilgandan keyin kiritilgan o'lchovlar ko'rinmaydi. Muddat 1–168 soat, standart 24. Havolani bilgan har kim ochishi mumkin, shifokor hisobi 8-bosqichda qo'shiladi.

## Maket qarorlari (2026-12-24)
- Bitta HTML fayl, server yo'q. Ma'lumot faqat brauzerning `localStorage` ida, hammasi namunaviy.
- Tibbiy qoidalar, retsept va taomlar `shared/` dan yig'iladi, maketda alohida nusxa yozilmaydi.
- Admin (8) va shifokor (2) ekranlari egasining so'rovi bilan olib tashlandi. (2026-12-26 da oddiy admin panel qaytdi, pastga qarang.)
- Telefon va SMS bilan kirish olib tashlandi (egasining so'rovi): ilova faqat bitta foydalanuvchi qurilmasida ishlatiladi. `login` va `otp` ekranlari, «Chiqish» tugmasi yo'q. Haqiqiy ilovada ma'lumotni qurilmada himoyalash (telefon qulfi yoki PIN) alohida hal qilinadi.
- Ruscha matnni loyiha jamoasi tarjima qilgan qoralama. Tibbiy xabarlarni ruscha biladigan shifokor ko'rib chiqishi kerak.
- Umumiy holat chirog'i: oxirgi glyukoza, bosim, TVI va bel ichidagi eng og'iri. Chegaralar `shared/medical_rules` dan, yangi chegara qo'shilmadi.
- Qadam telefon akselerometridan sanaladi (`maket/src/pedo.js`, sinov: `node maket/src/pedo.test.mjs`). Signal saqlanmaydi va yuborilmaydi. 8 ta tartibli qadamdan keyin sanay boshlaydi, shunda tasodifiy silkinish qo'shilmaydi.
- Kaloriya taxminiy: MET x 3.5 x vazn / 200 (daqiqasiga). Yurish suratidan MET: 100 qadam/daq = 3, 130 = 6 (CADENCE-Adults tadqiqotlari), oraliq chiziqli, 60 dan past = 2, 6 dan oshirilmaydi (yugurish kam hisoblanadi). Qo'lda yozilgan qadam 100 qadam/daq deb olinadi. Mashq 2.5 MET (2024 Adult Compendium, 02140). Masofa: bo'y x 0.415. Ovqat ekranidagi «20 qadam = 1 kkal» (PROMPT) o'zgarmadi, shuning uchun ikki hisob farq qiladi. Formulalarni mutaxassis ko'rib chiqishi kerak.
- Birinchi haqiqiy o'lchovda namunaviy qadam va mashqlar o'chadi. Sana haqiqiy: yangi kunda qadam tarixga o'tadi, kunlik belgilar noldan boshlanadi.
- Brauzer sensorni ekran yoniq va sahifa ochiq paytda beradi. Kun bo'yi fonda sanash uchun telefonga o'rnatiladigan ilova kerak.
- Reyting foydalanuvchining o'z kunlarini solishtiradi (qadam, mashq, kaloriya maqsadga nisbatan). Server yo'q, boshqa odamlar bilan solishtirilmaydi. Tibbiy natija va vaznga ball berilmaydi.

## Telefon ilovasi qarorlari (2026-12-25)
- APK maket sahifasini WebView'da ochadi, telefon imkoniyatlari `MainActivity.Bridge` orqali beriladi. Sabab: kompyuterda Flutter va Gradle yo'q, diskda joy kam, ekranlar esa tayyor. `maket/src/native.js` bitta kod bilan APK va brauzerda ishlaydi.
- WebView faqat ilova ichidagi `index.html` ni yuklaydi, boshqa har qanday so'rov to'siladi. Internetga faqat Java qismi, faqat Gemini manziliga chiqadi.
- Taom kaloriyasi uchun Google Gemini (egasining tanlovi). Kalitni foydalanuvchi kiritadi, u Android Keystore bilan shifrlanadi, kodda va git'da yo'q, JavaScript uni o'qiy olmaydi. Rasm yuborishdan oldin bir marta rozilik so'raladi. Rasm 1024 px gacha kichraytiriladi, joylashuv ma'lumoti (EXIF) tushib qoladi.
- AI javobi taxminiy: gramm va kaloriya chegaradan chiqsa olinmaydi, grammni foydalanuvchi tuzatadi. Homiladorlikda kaloriya ko'rsatilmaydi va saqlanmaydi.
- Server yo'q, shuning uchun yaqinlarga xabarni foydalanuvchi SMS yoki boshqa ilova orqali o'zi yuboradi. Qizil signal xabarida o'lchov qiymati yo'q. 103 ga avtomatik qo'ng'iroq qilinmaydi, raqam terilgan holda ochiladi.
- Shifokor havolasi (`share`, `shared`) va oflayn rejim ekranlari olib tashlandi: serversiz ma'nosi yo'q.
- Qadamni telefonning tizim sensori (`TYPE_STEP_COUNTER`) sanaydi, doimiy bildirishnoma bilan. Sanash o'chiq vaqtdagi qadam qo'shilmaydi.
- Imzo kaliti `android/keys/` da. Yo'qolsa, o'rnatilgan ilovani yangilab bo'lmaydi, o'chirib qayta o'rnatish kerak, bunda ma'lumot o'chadi.

## 1.1 qarorlari (2026-12-26)
- Matnlar `shared/content/` da: `videos`, `diseases`, `plans`, `vegetables`. Hammasi qoralama, shifokor tekshirmagan, ilovada ham shunday yozilgan.
- Kunlik reja yangi chegara qo'shmaydi, holat `medical_rules` dan olinadi. Shoshilinch natija va past qandda faqat 103 va shifokor, homiladorlikda faqat shifokor, qizilda birinchi ish qabulga yozilish va yurish oshirilmaydi. Yurganda ko'krak siqilishi belgilansa, 30 kun yurish va mashq berilmaydi. «Har 2 kunda 5 daqiqa» qadami bizniki, manbadan emas.
- Kasallik: AI faqat ro'yxatdagi 10 kasallik va belgilarning identifikatorini qaytaradi, matni ekranga chiqmaydi. Xavfli belgilar AI'dan oldin telefonda so'raladi. Yurganda ko'krak siqilishi belgilansa, yurak kasalligi har doim birinchi turadi. Ism, telefon, tug'ilgan yil yuborilmaydi, yosh oralig'i yuboriladi. AI bo'lmasa, telefondagi ro'yxat bo'yicha solishtiriladi: ball tizimi bizniki, tibbiy shkala emas.
- Uyqu: ekran o'chiq va qadam yo'q eng uzun oraliq, 20:00–12:00. Faqat ekran o'chgan/yongan va qadam bo'lgan vaqt 48 soat saqlanadi. Odam tasdiqlamaguncha hisobga kirmaydi.
- Video: YouTube'ning rasmiy pleeri. APK'da alohida oynada, unda `Native` ko'prik yo'q. Reklama to'silmaydi. «Dorisiz davolash» va'da qilgan kanallar olinmadi.
- Sabzavot raqamlari USDA SR Legacy'dan, foizlar FDA kunlik me'yoridan hisoblanadi.
- Admin: bitta parol (`ADMIN_PASSWORD`), HttpOnly cookie, 8 soat. Urinishlar hisobi har server nusxasida alohida, shuning uchun asosiy himoya uzun parol. Ma'lumot yopiq Vercel Blob'da bitta JSON. Foydalanuvchi ma'lumoti serverga umuman bormaydi, ilova faqat o'qiydi.
- Yangilik bildirishnomasi: Firebase'siz, telefon taxminan 6 soatda bir tekshiradi, darhol kelmaydi.

## 1.2 qarorlari (2026-12-26)
- Admin matnlari APK ichidagi asl matn ustiga qo'yiladi. Bitta maydoni buzuq bo'lsa, yozuv butunlay olinmaydi va asl matn ko'rinadi. Internet yo'q bo'lsa, oxirgi olingan nusxa ishlaydi.
- Insult, xavfli belgilar, qizil-sariq chegaralar, belgilar ro'yxati va reja tartibi admindan o'zgarmaydi. Retsept nomi ham: haftalik menyu nom bo'yicha saqlanadi.
- Shifokor belgisi matnning barmoq iziga bog'langan, matn o'zgarsa server uni o'zi olib tashlaydi. Belgini admin qo'yadi, ilova shifokorning shaxsini tekshirmaydi.
- Yangi versiya havolasi faqat shu repozitoriyning GitHub Releases'i yoki saytimizdagi `.apk`: parol o'g'irlansa ham begona dasturga havola qo'yib bo'lmaydi. Ilova APK'ni o'zi o'rnatmaydi, brauzerda ochadi.
- Tarix alohida `history.json` da, 20 holat, 3 MB gacha. Har saqlashda Blob'ga 2 ta yozish ketadi (bepul chegara oyiga 2 000, ya'ni taxminan 1 000 saqlash).

## 1.3 qarorlari (2026-12-27)
- Kaloriya o'lchagich: internetsiz taom ro'yxati 5 tadan 55 taga kengaytirildi (8 kategoriya), qidiruv va porsiya bilan. Rasm-AI (shaxsiy Gemini kaliti) o'z joyida qoldi; kalit yo'q, internet yo'q yoki chegara tugasa, ro'yxatga o'tadi ("ikkalasi birga").
- Umumiy server kaliti qo'shilmadi: foydalanuvchi AI provayderini tanlamadi ("ro'yxatni tanladim"). Ya'ni rasmdan aniqlash hamon har foydalanuvchining o'z kalitini talab qiladi; ro'yxat esa hammaga kalitsiz ishlaydi.
- Kaloriya qiymatlari TAXMINIY (1 o'rtacha porsiya uchun), "~" va "тахминий" belgisi bilan. Tibbiy doza emas, qo'llanma. Keyin shifokor/admin tuzatishi mumkin (hozircha built-in).
- Hisob mantig'i o'zgarmadi: PORT (×0.8/×1/×1.25) va mealEq (qadam/daqiqa) o'sha-o'sha.

## 1.4–1.5 qarorlari (2026-12-27)
- AI model: `gemini-3.6-flash` → `gemini-3.5-flash-lite` → `gemini-flash-latest` (doimiy taxallus zaxira). Model eskirsa ilova to'xtamaydi.
- AI kamera hammaga: foydalanuvchi so'rovi bilan qaror o'zgardi — endi umumiy server kaliti bor (`GEMINI_API_KEY`, faqat Vercel'da, kodda yo'q). Kalitsiz telefon rasmni `api/ai.js` proxy orqali yuboradi; proxy kalitни qo'shib Gemini'ga uzatadi, rasmni saqlamaydi va logga yozmaydi. O'z kaliti borlar to'g'ridan-to'g'ri Google'ga (Java `post`). WebView tashqi so'rovni bloklagani uchun proxy ham Java `HttpURLConnection` orqali ketadi.
- Maxfiylik qoidasi aniqlashtirildi: "ilova serverga hech narsa yubormaydi" endi AI uchun istisno — kalitsiz holatда rasm/belgilar serverimiz orqali o'tadi (saqlanmaydi). Rozilik va maxfiylik matnlari shuni ochiq aytadi.
- Xarajat nazorati: asosiy chek — Gemini kaliti kvotasi (bepul kalit qo'yilsa xarajat $0, Google o'zi cheklaydi). Serverда bir nusxada kunlik tahminiy chek (GLOBAL_DAY) ham bor. Alohida Blob/KV hisoblagich qo'shilmadi (Blob'ga bog'liq bo'lmasin).
- Dori eslatma tovushi: kanal yaratilgandan keyin Android uning tovushini o'zgartirmaydi, shuning uchun yangi kanal nomi (`reminders2`) + aniq tovush/tebranish. Samsung batareya tejashда eslatma kechikmasligi uchun `meds` ekranida batareya cheklovini olish tugmasi.
- Tovush haqiqatda chiqishini faqat telefon tasdiqlaydi (JVM'да sinab bo'lmaydi).

## Web PWA qarori (2026-12-27)
- Vercel sayti to'liq ilova qilindi (foydalanuvchi so'rovi: "huddi ilovadek ishlasin"). PWA (manifest + service worker) — o'rnatiladi, offline ochiladi, standalone to'liq ekran.
- Web AI: brauzerда `fetch` to'g'ridan-to'g'ri `/api/ai` proxy'ga boradi (same-origin; WebView tashqi so'rov to'sig'i faqat APK'da). Shuning uchun `aiSend` ikki yo'l: APP→`N.ai` (Java), web→`fetch`.
- App rejimi: standalone YOKI <760px ekranда `.app` klassi JS orqali. Desktop brauzerда maket ramkаsi qoladi (havolani ulashish/namoyish uchun qulay). APK o'zi build'да `class="app"` oladi, shuning uchun bu JS faqat web uchun (`!window.Native`).
- SVG ikonка: PNG yasash vositasi yo'q (ImageMagick yo'q, faqat Windows `convert`). Android Chrome manifest SVG ikonkани qo'llaydi (Chrome 91+), auditoriya Android — shuning uchun `icon.svg` (`any` + `maskable`), PNG shart emas.
- Service worker: tarmoq-avval, keshга tushirib boriladi; `/api/` va `/admin` hech qachon keshlanmaydi (doim yangi). Kesh nomi `soglom-v1` — qobiq o'zgarsa versiya oshiriladi.

## Ovozli AI qarori (2026-12-28, 1.6)
- Sabab: raqobatchi (mediik.uz, aqlli braslet + ilova) marketingida asosiy sotuv nuqtasi — «AI natijani o'zbekcha ovozда tushuntiradi, u bilan gaplashasiz». Foydalanuvchi so'rovi bilan shu g'oyani oldik, lekin qurilmasiz/bepul tarzda.
- Qayerga: AI taom natijasi (`scanresult`) ekranига «Овозли тушунтириш» tugmasi. Ilovada ovoz allaqachon bor edi (`say()`, `listen()`, `readScreen()`, `readRec()`) — faqat AI natijasини ovozда o'qish yo'q edi. `readRec` naqshi aynan takrorlandi.
- Nega AI (chat) emas, taom natijasi: haqiqiy AI (Gemini) natijasi — taom skaneri. Ovozли yordamchi (`assistant`/`ask1`) qoidага asoslangan, u allaqachon ovoz bilan ishlaydi. Shuning uchun eng katta bo'shliq — AI natijasini ovozда tushuntirish.
- Matn qanday yig'iladi: har bo'lak alohida tarjima qilinadi (`ru()` butun satrни izlagani uchun), keyin `say()` tilni tanlaydi. Taom nomlari AI'dан to'g'ri tilда keladi (rusча so'rovда — ruscha nom). Yangi tarjima: 2 ta (`Овозли тушунтириш`, `Таомингизда тахминан # ккал`); «AI ишончи …» allaqachon bor edi.
- Tibbiy chegara: ovozли matn faqat kaloriya bahosi (taxminiy, ekrandagidek) — doza yoki tashxis o'ylab topilmaydi. Hom. holatда kaloriya o'qilmaydi.
- Cheklov (halol): ovoz qurilmada o'zbek/turk/rus TTS ovozi bo'lsagina chiqadi; yo'q bo'lsa xabar beriladi. Bu APK va web uchun bir xil (`index.html`ga kiradi).

## Smartwatch / soat qarori (2026-12-28)
- Savol: foydalanuvchining smartwatch'iga (Amazfit/Mi Band turi) ilovani o'rnatish. Javob: **mumkin emas** — bu bandlar Android emas (yopiq proshivka), umuman uchinchi tomon APK qabul qilmaydi. Wear OS soatлари APK oladi, lekin ozchilik va telefon UI sig'maydi. Apple Watch — Android APK yurmaydi.
- To'g'ri model: soat ilovani yuritmaydi, **datchik** bo'lib ma'lumotни telefonга beradi. Android'да standart ko'prik — Health Connect (soat ilovasi → Health Connect → bizning ilova o'qiydi). Mediik ham shu modelда.
- Foydalanuvchi tanlovi: «avval yengil (qo'lda), keyin Health Connect».
- 1-bosqich (bajarildi): qo'lda yurak urishi (puls) o'lchovi — `hr`/`hrentry`. Har qanday soat bilan ishlaydi (foydalanuvchi raqamni o'zi kiritadi), APK deyarli o'smaydi, offline, sof Java.
- Puls uchun svetofor bahosi YO'Q: tekshirilган tibbiy chegара yo'q, o'ylab topilmaydi (PROMPT qoidаси). Faqat qayd + grafik + shifokorga yo'naltirish. `mstat` da hr → gray (himoя uchun), lekin hech qayerда lamp ko'rsatilmaydi; umumiy `history` dan chiqarilган.
- 2-bosqich (keyin): Health Connect avtomat o'qish. Og'ir — loyihага Kotlin + AndroidX + coroutines kiradi, Gradlesiz AAR ulash murakkab, APK 197 KB dan bir necha MB ga o'sadi, yig'ilishi oldindan kafolatsiz. Faqat Health Connect'ни qo'llайдиган bandlarda. Alohida qaror talab qiladi.
- YECHILDI (2026-12-28): `connect-client` bog'liqliklari tekshirildi — guava (~3MB), protobuf, kotlinx-coroutines, androidx.core + androidx.activity (resurs olib keladi → qo'lda aapt2 merge + R-klass). Bu bog'liqlik grafigi va resurs merge aynan Gradle+AGP ishi; Gradlesiz sof-Java pipeline amalda bajarolmaydi, tree-shaking yo'qligidan APK ~6–10 MB bo'lardi. QAROR: HC hozirgi vaqtinchalik WebView APK'ga qo'shilmaydi — rejadagi Flutter ilovasida `health` paketi orqali qilinadi (o'sha yerda standart va oson, aks holda baribir qayta yoziladi). Interim — 1.7 dagi qo'lda puls. (Google Maven ochiq; Gradle/kotlinc o'rnatilmagan.)

## Flutter va soat (2026-12-28)
- TUZATISH: foydalanuvchi soati Amazfit emas, **Laxasfit**. Laxasfit ilovasi Health Connect'ga yozishiga dalil topilmadi (Play sahifasida aytilmagan, bitta sharhda boshqa ilovaga ulanmasligi yozilgan). Demak HC bu soat uchun ishlamasligi mumkin; zaxira yo'l: qo'lda kiritish yoki Bluetooth (standart Heart Rate xizmati 0x180D bo'lsa).
- HC model tanlamaydi: ilovasi HC'ga yozadigan har qanday soat mos. Ilova ichida aynan shunday yozilgan, modellar ro'yxati va'da qilinmaydi.
- Paket id `.next` qo'shimchasi bilan: paritetgacha eski ilova yonida turadi. Keyin olib tashlanadi va `android/keys` kaliti ulanadi.
- Soatdan minglab nuqta emas, kunlik xulosa (oxirgi, min, max, o'rtacha) saqlanadi. Pulsga svetofor yo'q.
- Hisobotda glyukoza yonida o'lchov vaqti (och qoringa / ovqatdan keyin) yoziladi: baho shunga bog'liq. Vebda bu yo'q edi.
- Vazn ekranidagi «Изоҳ» maydoni ko'chirilmadi: vebda u saqlanmasdi.
- Bluetooth: `universal_ble` (BSD-3). `flutter_blue_plus` olinmadi: litsenziyasi pub.dev'da aniqlanmagan. Avval faqat tekshiruv ekrani; doimiy o'qish soat signalni berishi tasdiqlangach qo'shiladi. Brendning yopiq protokoli teskari muhandislik qilinmaydi.
- Bluetooth pulsi faqat ilova ochiq turganda o'qiladi. Fon xizmati qo'shilmadi: doimiy bildirishnoma, batareya va Xiaomi cheklovlari bor, alohida qaror kerak.
- Soat faqat aniq manzili bilan ulanadi, nomi bilan emas: yaqindagi bir xil modeldagi begona soat pulsi yozilib qolmasin.
- Bluetooth pulsi alohida belgi (`ble`) bilan saqlanadi: Health Connect qayta o'qilganda yoki uzilganda o'chmaydi, chunki nusxasi boshqa joyda yo'q. Uzishda «yozuvlar qolsin» yoki «o'chirish» so'raladi.
- Bluetooth pulsi WebView APK'ga ham qo'shildi (1.8). Health Connect'dan farqi: Android'ning o'z `BluetoothGatt` API'si yetarli, kutubxona va Gradle kerak emas. Flutter to'liq paritetga yetguncha asosiy APK shu.
- Telefondagi Google hisobi yoki Gemini obunasini avtomat ulash qilinmadi: Google hujjatlarida bunday usul topilmadi, OAuth esa ilovaning Cloud loyihasini talab qiladi. Rasmiy yo'l foydalanuvchining o'z API kaliti; kalitsiz umumiy server ishlaydi.
- Google shartlari Gemini API bilan tibbiy maslahat berishni taqiqlaydi va 18+ talab qiladi. Shuning uchun suhbat tashxis, me'yor va doza bermaydi, 18 yoshgacha o'chiq.
- Suhbatda birinchi `gemini-3.5-flash-lite`: sinovda taxminan 2-5 soniya, `gemini-3.6-flash` esa ko'pincha 15 soniyada ham javob bermadi. Har model uchun 12 soniya kutiladi.
- Google orqali kirish majburiy emas: ilova internetsiz ham ishlashi va kundalik telefonda qolishi kerak. Server hisobni saqlamaydi, faqat imzolangan kalit beradi.
- Google hisobi bilan kirish Gemini kvotasini o'sha hisobga o'tkazmaydi: so'rov serverdagi kalit orqali ketadi. Odamning o'z kvotasi faqat o'z API kaliti bilan ishlaydi.
- Kunlik chek server nusxasi xotirasida, ya'ni taxminiy. Aniq hisob uchun baza kerak bo'ladi.
- Sotuv botida mijozning ismi, telefoni va manzili saqlanmaydi: faqat sotuvchining Telegram chatiga boradi. Blob'da mahsulot, buyurtma raqami, summa, holat va xabar kutayotganlarning Telegram raqamli ID'si turadi.
- Buyurtma suhbat bilan emas, bitta forma (mini-ilova) bilan olinadi: server har qadamda holat saqlamaydi, Blob'ning bepul chegarasi (oyiga 2000 yozish) tejaladi.
- Botda onlayn to'lov yo'q: to'lov va yetkazish telefonda kelishiladi. Click yoki Payme savdo rasmiylashtirilgandan keyin.
- 2026-12-29: Google orqali kirganda Gemini o'zi yoqiladi: AI roziligi va kirish bitta oynada so'raladi («Розиман, кириш» / «AI’сиз кириш»). Rozilik kirish tugaganda kuchga kiradi, bekor qilinsa yoki 18 yoshgacha bo'lsa yoqilmaydi. Belgi va sog'liq qiymatlari uchun alohida rozilik (`aiMed`) saqlanib qoldi.
- Odamning o'z Gemini kvotasini Google kirishi orqali ulash bo'lmaydi: Google xodimi forumda uchinchi tomon ilovalariga oddiy API kalitni tavsiya qilgan (discuss.ai.google.dev/t/209101). Shuning uchun so'rov server kaliti bilan ketadi, chek har hisobga alohida.
