# Соғлом ҳаёт 30+

Vazifa: [PROMPT.md](PROMPT.md) · Holat: [PROGRESS.md](PROGRESS.md) · Qarorlar: [DECISIONS.md](DECISIONS.md)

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
