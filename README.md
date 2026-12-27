# Соғлом ҳаёт 30+

Vazifa: [PROMPT.md](PROMPT.md) · Holat: [PROGRESS.md](PROGRESS.md) · Qarorlar: [DECISIONS.md](DECISIONS.md)

## Hozirgi ilova: maket, APK va admin panel

```powershell
node maket/build.mjs
```

```powershell
node android/build.mjs
```

```powershell
npm test
```

Birinchisi `maket/index.html`, `admin.html`, `admin.js` ni yig'adi (Vercel o'zi yig'maydi, commitdan oldin shart). Ikkinchisi sinovlar bilan imzolangan APK chiqaradi. Uchinchisi admin API sinovi (oldin `npm install`). Admin panelni kompyuterda ko'rish: `node test_api/serve.mjs`, http://localhost:8124/admin, ma'lumot xotirada turadi.

Ovqat: AI kamera (shaxsiy Gemini kaliti bilan) va 55 ta o'zbek taomli internetsiz ro'yxat — qidiruv, kategoriya, porsiya. AI yo'q yoki chegara tugasa, ro'yxatga o'tadi.

Admin panelda: yangiliklar, videolar, ilova matnlari (kasallik, kunlik reja, sabzavot, retsept) va shifokor belgisi, yangi versiya xabari, oxirgi 20 o'zgarish tarixi.

### Yangi versiya haqida xabar berish
1. `android/AndroidManifest.xml` da `versionCode` va `versionName` ni oshiring, `node android/build.mjs`.
2. GitHub → Releases → Draft a new release → APK faylni biriktiring → Publish. APK hammaga ochiq bo'ladi.
3. Admin → Yangi versiya: raqam, havola va nima yangiligi. Faqat shu repozitoriy Releases'i yoki saytimizdagi `.apk` havolasi qabul qilinadi.

### Admin panelni Vercel'da yoqish (bir marta)
1. Vercel → `tibbiyot` loyihasi → Storage → Create → Blob → **Private** → loyihaga ulang.
2. Settings → Environment Variables → `ADMIN_PASSWORD`, kamida 12 belgi, Production. Parolni hech kimga yubormang va kodga yozmang.
3. Deployments → oxirgisi → Redeploy.
4. https://tibbiyot-eta.vercel.app/admin

Parolni almashtirsangiz va qayta joylasangiz, eski kirishlar bekor bo'ladi.

### AI kamerani hammaga yoqish (ixtiyoriy, bir marta)
Bu bo'lmasa ham ilova ishlaydi: foydalanuvchi o'z Gemini kalitini qo'yadi yoki ro'yxatdan tanlaydi.
1. [aistudio.google.com/apikey](https://aistudio.google.com/apikey) — **bepul** Gemini kaliti oling.
2. Vercel → Settings → Environment Variables → `GEMINI_API_KEY`, Production. Kodga yozmang.
3. Deployments → oxirgisi → Redeploy.

Shundan keyin kalitsiz foydalanuvchilar ham ovqatni rasmga olib kaloriya chiqaradi (rasm `api/ai.js` orqali Gemini'ga boradi, saqlanmaydi). Bepul kalit = xarajat yo'q; Google kvotasi ko'p foydalanuvchida chegara qo'yadi.

# Eski yo'nalish (to'xtatilgan): backend va web

## Docker'siz ishga tushirish (Windows)

Kerak: Python 3.12, Node 24. Birinchi marta, loyiha papkasida:

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.lock -e "backend[dev]"
npm --prefix web ci
```

Keyin ikki terminalda:

```powershell
backend/.venv/Scripts/python backend/dev.py
```

```powershell
npm --prefix web run dev
```

- Web: http://localhost:5173
- API hujjati: http://localhost:8000/docs
- Demo telefon: `+998000000001`. SMS kod API terminalida `[DEV SMS]` qatorida chiqadi.

## Docker bilan

`.env.example` dan `.env` oching, `SECRET_KEY` ni to'ldiring, keyin `make up` va `make demo`. Web: http://localhost:8080

## Testlar

```powershell
cd backend; .venv/Scripts/python -m pytest -q --cov=app
```

```powershell
npm --prefix web test
```

API o'zgarsa: `make types` (openapi.json va web turlarini yangilaydi).
