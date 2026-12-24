# «СОҒЛОМ ҲАЁТ 30+» — TO'LIQ ILOVA UCHUN MASTER PROMPT

Manbalar: TZ v2.0 (docx) va Figma «Sog'lom hayot 30+ — UI/UX v2.1»
Figma: https://www.figma.com/design/iOVf7iTU1T0igipLPvE2AO

> **Qanday ishlatiladi:** bu faylni bo'sh loyiha papkasiga `PROMPT.md` nomi bilan qo'ying, yoniga TZ faylini ham qo'ying. Keyin AI'ga yozing: «PROMPT.md ni to'liq o'qi va 0-bosqichdan boshla». Keyingi suhbatlarda: «PROMPT.md va PROGRESS.md ni o'qi, davom et».

---

## 1. SENING ROLING VA VAZIFANG

Sen tajribali full-stack jamoasan: Flutter, FastAPI, web-admin, QA va xavfsizlik muhandisi. Vazifang — «Соғлом ҳаёт 30+» tizimini **haqiqatan ishlaydigan** holatda qurish:

1. **Mobil ilova** (Android 8.0+, iOS 14.0+): 79 ta ekran.
2. **Backend API**: ma'lumotlar bazasi, sinxronlash, eslatmalar, PDF.
3. **Web**: admin panel (8 ta ekran) va shifokor kabineti (2 ta ekran).

**Maqsad:** 30 yoshdan oshgan, tibbiy ma'lumoti yo'q odamlarga ovqatlanish, harakat, gigiyena, uyqu va sog'liq ko'rsatkichlarini oddiy «Светофор» (yashil/sariq/qizil) tili bilan kuzatishga yordam berish.

### Buzilmaydigan ish qoidalari

- **Soxta ish qilma.** Figmadagi «демо» yozuvli tugmalar mahsulotda haqiqiy ishlashi kerak. `TODO`, bo'sh handler va ishlamaydigan tugma qoldirma.
- **Tashqi xizmat kaliti bo'lmasa**, adapter interfeysi va lokal «dev» variantini yoz (9-bo'lim). Dev variant ekranda va logda ochiq belgilansin. Release build'da dev variant yoqilgan bo'lsa, build to'xtasin.
- **Bosqichma-bosqich ishla** (13-bo'lim). Har bosqich oxirida testlarni ishga tushir, natijasini ko'rsat. Test o'tmasa keyingi bosqichga o'tma.
- Har bosqichdan keyin `PROGRESS.md` ni yangila: nima tayyor, nima qoldi, qanday ishga tushiriladi, ma'lum kamchiliklar.
- Tekshirmagan narsangni «ishlaydi» dema. Muhitda tekshirib bo'lmasa (masalan, iOS build uchun Mac kerak), shuni ochiq yoz.
- Tibbiy chegara, matn yoki doza o'ylab topma. Bu fayldagi qoidalardan foydalan, yetishmasa savol ber.
- Mayda texnik qarorlarni o'zing qabul qil va `DECISIONS.md` ga yoz. Faqat pul, tibbiyot, maxfiylik yoki qaytarib bo'lmaydigan qarorlarda to'xtab so'ra.
- Maxfiy kalitlarni kodga yozma. `.env.example` ber, `.env` ni git'ga qo'shma.

---

## 2. TIBBIY VA HUQUQIY CHEGARALAR (ENG MUHIM BO'LIM)

1. Ilova **tashxis qo'ymaydi**, dori **tavsiya qilmaydi**, doza **o'zgartirmaydi**.
2. Majburiy ogohlantirish onboarding'da va «Саломатлик харитаси» ekranida ko'rsatiladi. Aynan shu matn:

> «Ушбу илова тиббий ташхис қўймайди ва шифокор рецепти ўрнини босмайди. У соғлом турмуш тарзига риоя қилиш ва кўрсаткичларни кузатиб бориш учун ёрдамчи воситадир».

3. Foydalanuvchi «Тушундим ва розиман» ni bosmasa, ilovaga kirmaydi. Rozilik versiyasi va vaqti saqlanadi.
4. **Qizil signal** chiqqanda faqat quyidagilar taklif qilinadi: oilaviy poliklinikaga qo'ng'iroq, 103 ga qo'ng'iroq, oilaga xabar berish (rozilik bo'lsa).
5. Qo'ng'iroq oldidan tasdiq ekrani chiqadi, keyin telefonning terish oynasi raqam bilan ochiladi. Ilova o'zi avtomatik qo'ng'iroq qilmaydi. 103 internetsiz ham ishlaydi.
6. Matnlarda «сизда диабет бор» kabi xulosa taqiqlanadi. To'g'ri shakl: «кўрсаткич меъёрдан юқори, шифокорга кўрининг».
7. Barcha tibbiy chegaralar kodga sochilmaydi. Ular bitta **versiyalangan qoidalar to'plamida** (`medical_rules`) turadi. Yangi versiya faqat «Клиник ревьюер» tasdiqlagach faollashadi. Har o'lchov qaysi qoida versiyasi bilan baholanganini saqlaydi.
8. Bu fayldagi 1.0 versiya qoidalari shifokor tasdig'igacha `draft` holatida. Dev'da ishlatiladi, ommaviy relizdan oldin tasdiq shart.

---

## 3. TEXNOLOGIK STEK

| Qatlam | Texnologiya | Izoh |
|---|---|---|
| Mobil | Flutter (joriy stable), Riverpod, go_router | Clean Architecture, feature bo'yicha papkalar |
| Lokal baza | Drift (SQLite), shifrlangan | Sog'liq ma'lumoti faqat shu yerda. Hive faqat maxfiy bo'lmagan kesh uchun |
| Maxfiy saqlash | flutter_secure_storage | Tokenlar va baza kaliti |
| Backend | Python 3.11+, FastAPI, SQLAlchemy 2 async, Alembic, Pydantic v2 | `/api/v1`, OpenAPI |
| Baza va navbat | PostgreSQL 16, Redis, Celery + beat | Eslatma, statistika, PDF |
| Fayllar | S3-mos saqlash (MinIO) | Tibbiy hujjatlar, shifrlangan |
| Web | React + TypeScript + Vite, TanStack Query | Admin va shifokor, rollar bo'yicha |
| Grafik | fl_chart (mobil), Recharts (web) | |
| Animatsiya | Lottie | Oflayn ishlaydi |
| Qadamlar | HealthKit (iOS), Health Connect (Android), telefon qadam sensori (zaxira) | Google Fit o'rniga Health Connect |
| Push | FCM / APNs | Lokal eslatmalar internetsiz ishlaydi |
| Ishga tushirish | Docker Compose, Makefile, CI | |

Paketlarning joriy barqaror versiyasini o'rnatishdan oldin tekshir va versiyalarni qotir (lock).

### Repo tuzilishi

```
soglom-hayot/
  PROMPT.md  PROGRESS.md  DECISIONS.md  README.md  Makefile  docker-compose.yml  .env.example
  mobile/lib/{app,core,features,l10n}   mobile/test   mobile/integration_test
  backend/app/{api,core,domain,models,services,adapters,workers}   backend/migrations   backend/tests
  web/src/{admin,doctor,shared}
  shared/{medical_rules,foods,recipes,tts_dictionary,test_vectors}
```

`shared/test_vectors` da umumiy hisob-kitob misollari JSON'da turadi. Mobil va backend bir xil fayl bilan testlanadi, shunda natijalar farq qilmaydi.

---

## 4. DIZAYN TIZIMI (FIGMA v2.1)

**Ranglar**

| Token | Qiymat | Token | Qiymat |
|---|---|---|---|
| primary | `#176B4B` | text | `#17362D` |
| brandDark | `#0E4B35` | caution | `#895309` |
| softGreen | `#E1F2E8` | alert | `#A32C36` |
| canvas | `#F5F7F2` | information | `#255D82` |

Rang qiymatlari Figma skrinshotidan o'qilgan. Figma'ga kirish bo'lsa, 1-bosqichda bir marta solishtir.

**Tipografika:** Display 38 Bold, Heading 26 Bold, Section 19 Bold, Body 16 Regular, Label 14 Regular. Shrift Inter yoki o'zbek kirill harflarini (ў, қ, ғ, ҳ) to'liq qo'llaydigan shrift.

**Komponentlar:** asosiy tugma (yashil), ikkinchi tugma (oq, ramkali), xavf tugmasi (qizil), matn maydoni, status chip (Меъёр / Эътибор / Хавф сигнали), ikonkali ro'yxat kartasi, axborot kartasi, metrika kartasi, progress chizig'i, haftalik grafik, yuqori panel (orqaga + sarlavha).

**Holatlar:** yashil = меъёр, sariq = эътибор, qizil = хавф, kulrang = маълумот етарли эмас. **Rang hech qachon yagona signal emas**: har doim ikonka va matn bilan birga.

**Pastki menyu (5 ta):** Бош саҳифа · Саломатлик · Овқат · Фаоллик · Профиль.

**Inklyuzivlik**
- Bosiladigan joy kamida 48 px, asosiy tugmalar 56 px.
- Asosiy matn 16–18, pastki menyu yozuvi kamida 12 (Figmada juda mayda, kattalashtir).
- Tizim shrifti 200% bo'lganda matn kesilmasin.
- Matn kontrasti kamida 4.5:1, TalkBack va VoiceOver yorliqlari to'liq.
- Sozlamada: matn o'lchami, yuqori kontrast, ovozli o'qish, kam harakat.
- Har ekranda to'rt holat: yuklanmoqda, bo'sh, xato (qayta urinish bilan), oflayn.

**Tillar:** o'zbek kirill (asosiy), o'zbek lotin, rus. Matnlar kodda emas, ARB/JSON fayllarda. Kirill va lotin uchun alohida tarjima fayllari bo'lsin; lotin fayli skript bilan yaratiladi, keyin tekshiriladi. Til almashsa, ilova qayta ochilmasdan yangilanadi.

---

## 5. BIZNES MANTIQ (ANIQ FORMULALAR)

Hamma hisob sof funksiyalarda yoziladi va unit test bilan qoplanadi. Status eski o'lchovda qayta hisoblanmaydi.

### 5.1. Antropometriya
- `ТВИ = вазн_кг / (бўй_м)²`, 1 xonagacha ko'rsatiladi, status yaxlitlanmagan qiymatdan olinadi.
- ТВИ < 18.5 → sariq («вазн меъёрдан кам, шифокор билан маслаҳатлашинг»)
- 18.5 ≤ ТВИ < 25 → yashil («Вазнингиз меъёрда!»)
- 25 ≤ ТВИ < 30 → sariq («Эҳтиёт чораси: ширинлик ва оқ нонни камайтиринг, 30 дақиқа пиёда юринг»)
- ТВИ ≥ 30 → qizil («Хавф юқори: оилавий шифокор билан маслаҳатлашинг»)
- Bel aylanasi: erkak > 94 sm sariq, > 102 qizil; ayol > 80 sm sariq, > 88 qizil.
- Yosh: tug'ilgan yil bo'yicha 30+ tekshiriladi.
- Kiritish chegaralari: bo'y 120–220 sm, vazn 30–250 kg, bel 40–200 sm. Tashqaridagi qiymat saqlanmaydi, tushunarli xabar chiqadi.
- Homiladorlik belgilansa, ТВИ, bel, vazn va kaloriya baholari o'chadi hamda «шифокорингиз тавсиясига амал қилинг» chiqadi.

### 5.2. Suv
- `кунлик_мл = вазн × 30`, `стакан = round(мл / 250)`. Misol: 70 kg → 2100 ml → 8 stakan.
- Vazn kiritilmagan bo'lsa, shaxsiy norma o'rniga foydalanuvchi o'zi tanlagan maqsad ishlatiladi.
- Shifokor suvni cheklagan bo'lsa (yurak, buyrak), foydalanuvchi o'z chegarasini kiritadi va u formuladan ustun turadi. Bu ogohlantirish `water` ekranida doim ko'rinadi.

### 5.3. Glyukoza (ммоль/л, 1 xonagacha)

| Holat | Yashil | Sariq | Qizil |
|---|---|---|---|
| Оч қоринга | 4.0–5.9 | 6.0–6.9 | ≥ 7.0 |
| Овқатдан 2 соат сўнг | 4.0–7.7 | 7.8–11.0 | ≥ 11.1 |
| Past qand (ikkala holat) | — | 3.0–3.9 | < 3.0 |

- Kiritish chegarasi 1.0–35.0. O'lchash vaqti (och qoringa / ovqatdan keyin) majburiy.
- Xabarlar TZ bo'yicha:
  - och qoringa sariq: «Предиабет хавфи! Ширинлик ва оқ нонни тўхтатинг, 40 дақиқа юринг»
  - och qoringa qizil: «Диққат! Қанд юқори. Оилавий поликлиника шифокорига кўрининг»
  - ovqatdan keyin sariq: «Кечки овқатни енгил сабзавотли салат билан алмаштиринг»
  - ovqatdan keyin qizil: «Шифокор кўриги зарур!» Oilaga xabar faqat rozilik bo'lsa ketadi.
- Past qand uchun «юринг» yoki «ширинликни тўхтатинг» degan maslahat **hech qachon chiqmasin**. Matn: «Қанд паст. Зудлик билан шифокорга ёки 103 га мурожаат қилинг».

### 5.4. Qon bosimi (мм сим. уст.)

| Holat | Shart |
|---|---|
| Past, sariq | yuqori < 90 yoki pastki < 60 |
| Yashil | yuqori 90–129 va pastki 60–84 |
| Sariq | yuqori 130–139 yoki pastki 85–89 |
| Qizil | yuqori ≥ 140 yoki pastki ≥ 90 |
| Qizil, shoshilinch | yuqori ≥ 180 yoki pastki ≥ 120 |

- Ikki son turli zonada bo'lsa, og'irrog'i olinadi (shoshilinch > qizil > sariq > yashil). Yuqori son pastkidan katta bo'lishi shart. Puls ixtiyoriy.
- Shoshilinch holatda 103 tugmasi birinchi turadi. Matn: «Кўкрак оғриғи, нафас қисиши, ҳолсизлик ёки нутқ бузилиши бўлса, дарҳол 103 га қўнғироқ қилинг».

### 5.5. Ovqat → harakat
- Porsiya: Ёғи кам / Парҳез ×0.80, Ўртача порция ×1.00, Ёғли / Катта порция ×1.25.
- `қадам = ккал × 20`, `юриш_дақиқа = ккал / 5`, 5 ga yaxlitlanadi.
- **TZ jadvalidagi yurish daqiqalari o'z formulasiga mos emas** (палов: jadvalda 95, formulada 130). Bitta manba — formula.

| Таом | Бирлик | ккал | Қадам | Дақиқа |
|---|---|---|---|---|
| Тўй палови (ош) | 1 ликопча | 650 | 13 000 | 130 |
| Тандир сомса | 1 дона | 320 | 6 400 | 65 |
| Қайнатма шўрва | 1 коса | 280 | 5 600 | 55 |
| Иссиқ оқ нон | 1 бурда | 140 | 2 800 | 30 |
| Томорқа кўкатли салати | 1 коса | 55 | 1 100 | 10 |

- Birliklar faqat xalqona: коса, пиёла, ликопча, бурда, дона, кафт. Gramm ko'rsatilmaydi.
- Natija «ekvivalent» sifatida ko'rsatiladi, jazo yoki qarz sifatida emas. Matn: «юрганда эркин гаплаша оладиган ўртача тезликда», «бир кунда шарт эмас, бўлиб юринг».

### 5.6. Haftalik savolnoma (apparatsiz)
- 5 ta belgi: оғиз қуриши, овқатдан сўнг уйқу босиши, тез чарчаш, тез чанқаш, бош оғриғи. Javoblar: Ҳа / Йўқ / Билмайман.
- Omillar: yosh, ТВИ, ota-onada qand kasalligi, ota-onada qon bosimi.
- `draft` ball: har «Ҳа» = 1; yosh ≥ 45 = 1; ТВИ 25–29.9 = 1, ≥ 30 = 2; ota-onada qand = 2; ota-onada bosim = 1.
- 0–2 yashil, 3–5 sariq, ≥ 6 qizil. 3 va undan ko'p «Билмайман» → kulrang.
- Xulosa ball yoki kasallik nomini ko'rsatmaydi, faqat keyingi qadamni aytadi: «поликлиникада текширтиринг». Bu ballar TZ'da yo'q, shifokor tasdiqlashi shart.

### 5.7. Kunlik 4 qadam va haftalik odat
- (1) Сув ичиш, (2) Сабзавотлар, (3) Кунлик ҳаракат, (4) Гигиена ва уйқу. Bosh sahifadan 1 bosishda belgilanadi, noto'g'ri belgilansa qaytariladi.
- Sana foydalanuvchining lokal kuni bo'yicha (Asia/Tashkent).
- Haftada faqat **bitta** faol odat. Ketma-ketlik uzilsa, ayblovchi xabar chiqmaydi.
- Yutuqlar faqat odat uchun beriladi. **Vazn yoki tibbiy natija uchun ball berilmaydi.**

### 5.8. Mahalla reytingi
- Faqat rozilik bergan foydalanuvchilarning faollik foizi, ismsiz.
- Faol profil soni minimal guruhdan (standart 30, sozlanadi) kam bo'lsa, raqam o'rniga «—» va «Махфийлик» chiqadi. Bu tekshiruv serverda bajariladi.

---

## 6. MOBIL EKRANLAR (79 TA)

`id` Figmadagi freym nomi bilan bir xil va go_router marshruti sifatida ishlatiladi. Har ekranni qurishda Figma ko'rinishiga qara.

### 01 Кириш ва танишув (7)

| id | Ekran | Ishlashi |
|---|---|---|
| `welcome` | Хуш келибсиз | Til, «Бошлаш», «Менда аккаунт бор» |
| `language` | Тилни танланг | Ўзбекча / O'zbekcha / Русский, darhol qo'llanadi |
| `disclaimer` | Муҳим маълумот | Majburiy matn, maxfiylik, «Тушундим ва розиман» |
| `login` | Телефон рақами | +998 niqobi, «Кодни олиш» |
| `otp` | SMS код | 4 xona, avtomatik o'qish, qayta yuborish taymeri |
| `setup` | Шахсий маълумотлар 1/2 | Ism, tug'ilgan yil, jins, viloyat/tuman, mahalla |
| `bodysetup` | Тана кўрсаткичлари 2/2 | Bo'y, vazn, bel, oilaviy tarix; «Ҳозирча ўтказиб юбориш» |

### 02 Кунлик назорат (6)

| id | Ekran | Ishlashi |
|---|---|---|
| `home` | Бош саҳифа | Salomlashish, «2 / 4», 4 qadam, ovozli yordamchi, bildirishnomalar |
| `water` | Сув ичиш | Stakanlar, +1 стакан (250 мл), tarix, cheklov ogohlantirishi |
| `waterlogged` | Сув сақланди | Tasdiq, bekor qilish, bosh sahifaga |
| `weekly` | Ҳафталик одат | 7 kunlik kuzatuv, «Бугун бажарилди» |
| `habits` | Одатни танланг | Bitta odat tanlash |
| `achievements` | Менинг ютуқларим | Ketma-ketlik va yutuqlar |

### 03 Саломатлик (20)

| id | Ekran | Ishlashi |
|---|---|---|
| `health` | Саломатлик харитаси | Oxirgi natijalar, svetofor, ogohlantirish |
| `measure` | Янги кўрсаткич | Glyukoza, bosim, vazn, bel tanlash |
| `glucose` | Глюкоза | 7/30/90 kun grafigi, oxirgi o'lchovlar |
| `glucoseentry` | Глюкоза киритиш | Qiymat, o'lchash vaqti, sana-vaqt |
| `result` | Натижа сақланди | Status, tushuntirish, grafik |
| `redalert` | Эътибор талаб этилади | Poliklinika, 103, oilaga xabar; dori tavsiyasi yo'q |
| `bp` | Қон босими | Ikki chiziqli grafik, tarix |
| `bpentry` | Қон босимини киритиш | Yuqori, pastki, puls, vaqt |
| `bmi` | Тана вазни индекси | Hisob va izoh, bel aylanasi |
| `weight` | Вазн тарихи | Grafik |
| `weightentry` | Вазнни киритиш | Vazn, sana, izoh |
| `symptoms` | Ҳафталик саволнома 1/2 | 5 ta belgi |
| `symptoms2` | Оилавий тарих 2/2 | Ota-ona qand/bosimi |
| `symptomresult` | Саволнома хулосаси | Tashxissiz xulosa va keyingi qadam |
| `history` | Ўлчовлар тарихи | Filtr, tahrirlash, o'chirish, PDF |
| `report` | Шифокор учун ҳисобот | 30 kunlik jadval, PDF, ulashish |
| `passport` | Саломатлик паспорти | Hujjat, dori, o'lchov, ruxsatlar markazi |
| `documents` | Тиббий ҳужжатлар | PDF/rasm yuklash, bo'sh holat |
| `docreview` | Ҳужжатни текшириш | Topilgan matnni foydalanuvchi tekshirib tasdiqlaydi |
| `healthdisclaimer` | Тиббий огоҳлантириш | To'liq matn |

### 04 Овқатланиш (13)

| id | Ekran | Ishlashi |
|---|---|---|
| `food` | Овқатланиш | Bo'lim markazi, AI kamera |
| `camera` | AI калория сканери | Suratga olish, galereya, «Қўлда киритиш» |
| `scanresult` | Таом аниқланди | Taom, ishonch darajasi, 3 porsiya tugmasi, ekvivalent, tuzatish |
| `manualfood` | Таомни киритиш | Nom qidirish, birlik, porsiya |
| `garden` | Уйда нима бор? | Mahsulotlarni belgilash va qidirish |
| `recipes` | Мос рецептлар | Mosligi bo'yicha saralash |
| `recipe` | Рецепт | Masalliq, qadamlar, ovozli o'qish, saqlash |
| `season` | Мавсумий календарь | Joriy oy sabzavotlari birinchi |
| `plate` | Ликопча қоидаси | 50% sabzavot, 25% oqsil, 25% kepakli don |
| `mealplan` | Ҳафталик меню | Kunlar bo'yicha reja |
| `shopping` | Харид рўйхати | Menyudan avtomatik, belgilash |
| `foodhistory` | Овқат кундалиги | Kunlik yozuvlar |
| `salt` | Туз ва шакар | «Соғлом муқобил» kartalari |

`garden` mahsulotlari: исмалоқ, кашнич, шивит, лавлаги, сабзи, ошқовоқ, карам, помидор, бодринг, мош, ловия. Retseptlar faqat qovurilmagan: bug'da, dimlama, duxovka, xom salat.

### 05 Ҳаракат ва гигиена (8)

| id | Ekran | Ishlashi |
|---|---|---|
| `activity` | Фаоллик | Bugungi qadam va bo'limlar |
| `steps` | Қадамлар | Haftalik grafik, manbasi ko'rsatiladi |
| `gym` | Гимнастика | Bo'yin, bel, bo'g'im uchun 5–10 daqiqa |
| `gymdetail` | Енгил ҳаракатлар | Animatsiya, xavfsizlik matni |
| `gymplay` | Машқ режими | Taymer, ovozli sanoq, to'xtatish |
| `hygiene` | Гигиена ва уйқу | Kunlik belgilar |
| `hygieneguide` | Гигиена қўлланмаси | Qo'l, tish, ko'kat yuvish |
| `sleep` | Уйқу кузатуви | Yotish/uyg'onish, davomiylik, 22:30 eslatma |

Mashqda doim: «оғриқ ёки нафас қисиши бўлса, тўхтанг». Yarim tundan o'tgan uyqu to'g'ri hisoblansin (22:45–06:05 = 7 soat 20 daqiqa).

### 06 Оила ва созламалар (25)

| id | Ekran | Ishlashi |
|---|---|---|
| `profile` | Профиль | Bo'limlar markazi |
| `family` | Оилавий кабинет | Bog'langan yaqinlar |
| `invite` | Оила аъзосини қўшиш | Telefon va qarindoshlik; qarshi tomon tasdiqlaydi |
| `familyconsent` | Улашиш розилиги | Qizil signal, glyukoza/bosim, vazn/ovqat, hujjat alohida yoqiladi |
| `familymember` | Оила аъзоси | Faqat ruxsat berilgan ma'lumot, qo'ng'iroq |
| `meds` | Дори эслатмалари | Kunlik ro'yxat, «Қабул қилдим» |
| `medadd` | Дори эслатмаси | Nom, vaqt, shifokor ko'rsatmasi |
| `meddone` | Дори қайд этилди | Tasdiq |
| `assistant` | AI ёрдамчи | Matnli yordamchi, amal oldidan tasdiq |
| `voice` | Овозли ёрдамчи | «Бугун бир стакан сув ичдим» → tasdiq → yozuv |
| `alerts` | Хабарномалар | Ro'yxat, o'qilgan holati |
| `reminders` | Эслатмалар | Suv, gimnastika, uyqu, dori, ko'rik |
| `clinic` | Поликлиника | Biriktirilgan poliklinika, qo'ng'iroq |
| `clinicedit` | Поликлиника алоқаси | Nom va telefon |
| `emergency` | Шошилинч ёрдам | 103 va poliklinika |
| `emergencyconfirm` | Қўнғироқ тасдиғи | Tasdiqlangach terish oynasi |
| `settings` | Созламалар | Til, inklyuziv, maxfiylik, qurilma, eslatma, oflayn |
| `accessibility` | Инклюзив режим | Matn o'lchami, kontrast, ovoz, kam harakat |
| `privacy` | Махфийлик | Ruxsatlar, ulashish, eksport, o'chirish |
| `delete` | Аккаунтни ўчириш | Oqibatlar, OTP bilan tasdiq |
| `share` | Ҳисоботни улашиш | Muddatli havola (standart 24 soat) |
| `shared` | Улашиш тайёр | Havola, bekor qilish |
| `devices` | Қурилмалар | Health Connect / Apple Health, tonometr, glyukometr |
| `deviceconnect` | Қурилмани улаш | Ruxsat va qidiruv |
| `offline` | Интернетсиз режим | Kutayotgan yozuvlar, «Синхронлаш» |

Dori bo'limida ilova dozani o'zgartirmaydi va o'tkazib yuborilgan dozani qoplashni maslahat bermaydi. Oila a'zosi roziligini istalgan payt bekor qiladi va kirish darhol yopiladi.

---

## 7. WEB EKRANLAR (10 TA)

Chapda to'q yashil menyu, o'ngda kontent. Har sahifada «Аноним режим» eslatmasi.

| id | Ekran | Ishlashi |
|---|---|---|
| `admin` | Умумий статистика | Faol profil, faollik, odatlar, mahalla soni, dinamika |
| `adminareas` | Маҳалла статистикаси | Viloyat/tuman/davr filtri, kichik guruh yashirin |
| `adminactivity` | Фаоллик таҳлили | Suv, harakat, sabzavot, uyqu; haftalar bo'yicha |
| `admincontent` | Контент ва рецептлар | Ro'yxat, til va holat, yangi retsept |
| `adminedit` | Рецепт таҳрири | Kirill/lotin nom, mavsum, usul, qoralama, tekshiruvga yuborish |
| `adminrules` | Тиббий қоидалар назорати | Versiyalar, tasdiqlash, qaytarish |
| `adminaudit` | Махфийлик аудити | Kim, qachon, nima qildi |
| `adminsettings` | Админ созламалари | Rollar va ruxsatlar |
| `doctor` | Шифокор кабинети | Faqat bemor ulashgan hisobotlar va muddati |
| `doctorreport` | Улашилган саломатлик ҳисоботи | Ko'rsatkichlar, grafik, jadval; muddat tugasa yopiladi |

**Rollar:** Маҳалла админи, Поликлиника админи (ikkalasi faqat anonim statistika), Контент муҳаррири, Клиник ревьюер, Super Admin, Шифокор. Hech bir admin roli, jumladan Super Admin, shaxsiy tibbiy ma'lumotni ko'rmaydi. Admin kirishi: parol + TOTP. Kontent yo'li: қоралама → текширувда → тасдиқланган → нашр қилинган; muallif o'z materialini tasdiqlay olmaydi.

---

## 8. MA'LUMOTLAR BAZASI

TZ'dagi 6 ta jadval saqlanadi va kengaytiriladi:

- `users`: id UUID, phone_number UNIQUE, full_name, birth_year, gender, height_cm, weight_kg, waist_cm, family_diabetes_history, **family_hypertension_history**, **is_pregnant**, **water_limit_ml**, **language**, mahalla_id, created_at, **deleted_at**
- `health_metrics`: id, user_id, metric_type (glucose, bp, bmi, weight, **waist**), val_primary, val_secondary, **pulse**, meal_context, traffic_status (green, yellow, red, **gray**), **is_urgent**, **rule_version**, **source**, client_timestamp, server_synced_at
- `meals_activity_log`: id, user_id, food_name, **food_id**, portion_unit, portion_modifier (light, normal, heavy), calories_kcal, required_steps, walking_minutes, **source** (ai, manual), logged_at
- `garden_recipes`: id, title_uz, **title_uz_latn**, **title_ru**, ingredients_tags JSONB, season_tags JSONB, cooking_method, instructions_uz (+ lotin, rus), tts_normalized_text, youtube_video_id, **status**, **author_id**, **reviewer_id**
- `daily_checklist`: id, user_id, log_date, steps_count, water_glasses, vegetables_done, hygiene_done, sleep_hours; UNIQUE (user_id, log_date)
- `family_links`: id, parent_id, child_id, emergency_contact_phone, alert_enabled, **status**, **scopes JSONB**, **consented_at**, **revoked_at**

Qo'shimcha jadvallar: `regions`, `districts`, `mahallas`, `foods`, `water_events`, `sleep_logs`, `weekly_habits`, `symptom_surveys`, `medications`, `medication_logs`, `reminders`, `meal_plans`, `shopping_items`, `documents`, `share_links` (token faqat hash), `clinics`, `consents`, `devices`, `notifications`, `refresh_tokens`, `medical_rules`, `staff_users`, `audit_logs`, `sync_changes`.

Sinxronlanadigan jadvallarda `updated_at`, `deleted_at`, `version` bo'lsin. Vaqt UTC'da saqlanadi.

---

## 9. TASHQI XIZMATLAR (ADAPTERLAR)

| Xizmat | Haqiqiy | Dev varianti (kalitsiz) |
|---|---|---|
| SMS OTP | Mahalliy SMS provayder (Eskiz, Play Mobile yoki boshqa) | Kod faqat server logida |
| Taom aniqlash | TFLite + server Vision API | Tayyor test rasmlari uchun belgilangan javob, aks holda qo'lda kiritish |
| TTS | O'zbekcha serverli TTS, natija keshlanadi | Qurilma TTS'i, bo'lmasa tugma yashirin |
| Nutqni matnga | O'zbekchani qo'llaydigan xizmat | Matn kiritish oynasi |
| AI yordamchi | LLM, faqat backend orqali | Qoidaga asoslangan buyruqlar |
| Push | FCM / APNs | Lokal bildirishnoma |
| Video | Rasmiy YouTube pleer yoki o'z serverdagi video | Lottie animatsiya |

- **Taom aniqlash:** ishonch past bo'lsa, eng yaqin 3 variant ko'rsatiladi. Foydalanuvchi tasdiqlamasa, yozuv saqlanmaydi. Rasm tahlildan keyin o'chiriladi. Chet el serveriga yuborish alohida rozilik bilan.
- **YouTube:** reklamani bloklash YouTube qoidalariga zid. TZ'dagi «reklamasiz» talab uchun o'z serverdagi videolardan foydalan.
- **TTS normalizatori:** «ммоль/л» → «миллимоль литрда», «ккал» → «килокалория», «мм сим. уст.» → «миллиметр симоб устуни», «122/78» → «бир юз йигирма иккига етмиш саккиз». Lug'at `shared/tts_dictionary` da, testlar bilan.
- **AI yordamchi:** faqat ilova ichidagi amallar va umumiy sog'lom turmush. Ma'lumot yozishdan oldin har doim «Ҳа, тасдиқлайман». Dori, doza yoki tashxis so'ralsa, shifokorga yo'naltiradi. Xavfli belgi yozilsa, darhol `emergency` ekranini taklif qiladi. LLM'ga ism va telefon yuborilmaydi.

---

## 10. OFFLINE-FIRST VA SINXRONLASH

1. Har yozuv avval lokal bazaga tushadi, ekran darhol yangilanadi, keyin navbatga (outbox) qo'shiladi.
2. ID mijozda UUID sifatida yaratiladi. Takroriy yuborish dublikat yaratmaydi.
3. `POST /sync/push` va `GET /sync/pull?cursor=`. Kursor serverda beriladi.
4. Tahrirlanadigan yozuvlar: Last-Write-Wins, server UTC vaqti hal qiladi. O'lchovlar, suv va dori belgilari alohida voqea sifatida saqlanadi va **hech qachon bir-birini o'chirmaydi**. Kunlik suv soni voqealardan hisoblanadi.
5. O'chirish `deleted_at` orqali.
6. Internet qaytsa avtomatik urinish, xatoda ortib boruvchi kutish.
7. Internetsiz ishlashi shart: 4 qadam, suv, o'lchov va svetofor, grafik, retsept, gimnastika, eslatma, qo'lda ovqat, 103, PDF.
8. Internet kerak: OTP, server Vision, AI yordamchi, oila ulashish, shifokor havolasi.
9. Oflayn qizil signalda ekran darhol chiqadi. Oilaga xabar internet kelganda ketadi va foydalanuvchiga «ҳали юборилмади» deb aytiladi.

---

## 11. XAVFSIZLIK VA MAXFIYLIK

- HTTPS (TLS 1.3), access JWT 15 daqiqa, refresh 30 kun rotatsiya bilan, chiqishda bekor qilinadi.
- **OTP:** 4 xonali kod qisqa, shuning uchun 2 daqiqa muddat, 3 urinish, hash holda saqlash, telefon va IP bo'yicha limit, bir raqamga soatiga ko'pi bilan 5 ta SMS.
- Har so'rovda egalik tekshiruvi. Begona ID bilan so'rov 404 qaytaradi, bu testlansin.
- Tibbiy hujjat va hisobotlar shifrlangan, havolalar muddatli.
- Logda telefon, OTP, token va tibbiy qiymat bo'lmasin.
- Rozilik turlari alohida: tibbiy ma'lumot, oila, mahalla statistikasi, bulutli rasm tahlili. Har biri bekor qilinadi.
- Ma'lumot eksporti va akkauntni o'chirish haqiqiy ishlaydi. O'chirish 30 kun ichida yakunlanadi.
- Ishlab chiqarish bazasi O'zbekistondagi serverda, «Шахсий маълумотлар тўғрисида»ги қонунга muvofiq. Yakuniy huquqiy tekshiruvni yurist qiladi.
- Bildirishnomada qulf ekranida tibbiy qiymat ko'rinmasin.
- Zaxira nusxa har kuni, tiklash bir marta sinab ko'rilsin.

---

## 12. API (ASOSIY GURUHLAR)

```
/auth: otp/request, otp/verify, refresh, logout
/me: GET, PATCH, DELETE, export, consents
/sync: push, pull
/metrics: CRUD, summary?days=7|30|90
/foods, /meals, /vision/analyze
/recipes, /recipes/match, /season/current, /meal-plans, /shopping
/checklist, /water, /sleep, /habits, /surveys
/family: invites, accept, consent, members, revoke
/medications, /reminders, /notifications, /devices
/documents, /reports/pdf, /share-links
/assistant/message, /tts
/admin: stats, areas, activity, content, rules, audit, staff
/doctor: reports, reports/{id}
/health
```

Xato formati bir xil: `{ "code", "message_key", "details" }`. Ro'yxatlarda sahifalash bor. Butun API OpenAPI'da hujjatlanadi, web uchun turlar shundan yaratiladi.

---

## 13. BOSQICHLAR VA QABUL MEZONLARI

**0. Poydevor.** Repo, Docker, CI, `.env.example`, bo'sh ilovalar. Kerakli kalitlar ro'yxatini ber.
*Tayyor:* `make up` bilan baza, API va web ochiladi; `/health` 200 qaytaradi; Flutter bo'sh ilovasi ishga tushadi.

**1. Dizayn tizimi va navigatsiya.** Token, komponentlar, 3 til, 5 tab, 89 marshrut.
*Tayyor:* komponentlar galereyasi, shrift 200% da buzilmaydi. Hali qurilmagan marshrutlar ro'yxati PROGRESS.md da.

**2. Kirish va profil.** OTP, ogohlantirish, onboarding.
*Tayyor:* yangi foydalanuvchi ro'yxatdan o'tadi, chiqadi, qayta kiradi; OTP limitlari testlangan.

**3. Kunlik nazorat va sinxronlash.** 02-bo'lim, outbox.
*Tayyor:* samolyot rejimida 5 stakan suv yoziladi, internet yonganda serverda aynan 5 ta bo'ladi; ikki qurilma testi o'tadi.

**4. Sog'liq.** 03-bo'lim, qoidalar mexanizmi, PDF.
*Tayyor:* barcha chegara qiymatlari mobil va backendda bir xil natija beradi; 30 kunlik PDF kirill harflarini to'g'ri chiqaradi.

**5. Ovqatlanish.** 04-bo'lim, kamera.
*Tayyor:* kalitsiz qo'lda yo'l to'liq ishlaydi, porsiya hisobi to'g'ri, menyu xarid ro'yxatini yaratadi.

**6. Harakat, uyqu, eslatma, dori.** 05-bo'lim va 06 dan eslatmalar.
*Tayyor:* ruxsat berilmasa ham ilova ishlaydi; telefon qayta yonganda eslatmalar saqlanadi.

**7. Oila, ulashish, ovoz, AI yordamchi, sozlamalar.** 06-bo'lim qolgani.
*Tayyor:* rozilik bekor qilinsa kirish darhol yopiladi; roziliksiz qizil signal oilaga ketmaydi.

**8. Web.** 07 va 08-bo'limlar.
*Tayyor:* har rol faqat o'ziga ruxsat berilganini ko'radi; kichik mahalla raqami API javobida ham yo'q.

**9. Sinov va reliz.** Ishlash tezligi, xavfsizlik, inklyuzivlik, do'kon materiallari.
*Tayyor:* release APK/AAB yig'iladi; o'rnatish hajmi < 35 MB maqsad (ABI bo'yicha ajratish, model va videoni keyin yuklash); barcha marshrutlar ochiladi va ishlamaydigan tugma yo'q.

### Majburiy testlar
- **Chegaralar:** glyukoza 2.9, 3.0, 3.9, 4.0, 5.9, 6.0, 6.9, 7.0, 7.7, 7.8, 11.0, 11.1; bosim 89/70, 90/60, 129/84, 130/80, 120/85, 139/89, 140/80, 120/90, 180/100, 150/120; ТВИ 18.4, 18.5, 24.9, 25, 29.9, 30.
- **Hisob:** 165 sm va 70 kg → ТВИ 25.7, sariq; палов ×1.25 → 812.5 ккал, 16 250 qadam.
- **Integratsiya:** ro'yxatdan o'tish → o'lchov → qizil signal → oilaga xabar → PDF → shifokor havolasi → muddat tugashi.
- **Xavfsizlik:** begona ma'lumotga kirish, roldan tashqari so'rov, eskirgan token.
- Biznes mantiq qoplamasi kamida 90%.

---

## 14. BOSHLANG'ICH MA'LUMOTLAR

- 5.5 dagi 5 ta taom aynan kiritiladi. Qo'shimcha 30–40 ta milliy taom va 24+ retsept `draft` holatida tayyorlanadi, manbasi yoziladi, mutaxassis tasdig'igacha «тахминий» belgisi bilan.
- Mavsumiy kalendar 12 oy uchun, `draft`.
- Hududlar CSV orqali import qilinadi. Dev uchun: Андижон → Балиқчи → Чинобод va 2 ta «Намуна маҳалла». Rasmiy ro'yxatni o'ylab topma.
- Demo foydalanuvchi: Дилором Каримова, 1981, ayol, 165 sm, 70 kg, bel 82 sm. Demo ma'lumot faqat dev bazasida.

---

## 15. LOYIHA EGASIDAN KERAK BO'LADIGANLAR

Bular bo'lmasa ham dev variant bilan ishni davom ettir, lekin 0-bosqich oxirida ro'yxatni eslat:

1. SMS provayder shartnomasi va kaliti
2. Google Play va Apple Developer akkauntlari, iOS build uchun Mac
3. Firebase loyihasi
4. O'zbekistondagi server va domen
5. Vision, TTS va LLM xizmati tanlovi hamda budjeti
6. **Tibbiy qoidalarni tasdiqlaydigan shifokor** (2 va 5-bo'limlar)
7. Rasmiy mahalla va poliklinika ro'yxati
8. Gimnastika animatsiyalari yoki videolari, foydalanish huquqi bilan
9. Maxfiylik siyosati va foydalanish shartlari uchun yurist

---

## 16. HOZIR BOSHLA

1. Ushbu faylni va TZ'ni to'liq o'qi. Farq bo'lsa, shu fayl ustun turadi, farqni `DECISIONS.md` ga yoz.
2. Muhitni tekshir: Flutter, Docker, Python, Node versiyalari. Yetishmaganini ayt.
3. 0-bosqich rejasini 10 qatordan oshirmay yoz va darhol bajar.
4. Bosqich oxirida ber: nima ishlayapti, uni qanday ko'rish mumkin (aniq buyruqlar), test natijasi, nima qoldi.
5. Keyin navbatdagi bosqichga o't.
