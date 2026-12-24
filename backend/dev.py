"""Docker'siz lokal server: PostgreSQL + migratsiya + demo ma'lumot + API (http://127.0.0.1:8000)."""

import os
import subprocess
import sys
from pathlib import Path

import localpg

HERE = Path(__file__).resolve().parent


def main() -> None:
    server, url = localpg.start(HERE / ".pgdata", "soglom")
    env = os.environ | {"DATABASE_URL": url, "APP_ENV": "dev", "PYTHONUTF8": "1"}
    python = [sys.executable, "-m"]
    try:
        for step in (["alembic", "upgrade", "head"], ["app.cli", "seed"], ["app.cli", "seed-demo"]):
            subprocess.run(python + step, cwd=HERE, env=env, check=True)
        serve = ["uvicorn", "app.main:app", "--port", "8000", "--no-access-log"]
        subprocess.run(python + serve, cwd=HERE, env=env)
    except KeyboardInterrupt:
        pass
    finally:
        server.cleanup()


if __name__ == "__main__":
    main()
