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
- Admin (8) va shifokor (2) ekranlari egasining so'rovi bilan olib tashlandi.
- Telefon va SMS bilan kirish olib tashlandi (egasining so'rovi): ilova faqat bitta foydalanuvchi qurilmasida ishlatiladi. `login` va `otp` ekranlari, «Chiqish» tugmasi yo'q. Haqiqiy ilovada ma'lumotni qurilmada himoyalash (telefon qulfi yoki PIN) alohida hal qilinadi.
- Ruscha matnni loyiha jamoasi tarjima qilgan qoralama. Tibbiy xabarlarni ruscha biladigan shifokor ko'rib chiqishi kerak.
