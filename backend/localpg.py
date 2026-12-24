"""Docker'siz ishlash uchun lokal PostgreSQL (pgserver paketi). Faqat dev va testlar uchun."""

import json
import subprocess
import time
from pathlib import Path

import pgserver
import psutil

# Jarayon majburan o'chirilgan bo'lsa, PostgreSQL keyingi ochilishda ~40 soniya tiklanadi,
# pgserver esa atigi 10 soniya kutadi.
RECOVERY_SECONDS = 90


def _forget_dead_owners(data_dir: Path) -> None:
    """Majburan o'chirilgan jarayonlar ro'yxatda qolsa, pgserver bazani hech qachon to'xtatmaydi."""
    path = data_dir / ".handle_pids.json"
    if path.exists():
        alive = [pid for pid in json.loads(path.read_text()) if psutil.pid_exists(pid)]
        path.write_text(json.dumps(alive))


def start(data_dir: Path, database: str):
    """(server, asyncpg URL) qaytaradi. Server jarayon tugaganda to'xtaydi."""
    deadline = time.monotonic() + RECOVERY_SECONDS
    _forget_dead_owners(data_dir)
    while True:
        try:
            server = pgserver.get_server(data_dir, cleanup_mode="stop")
            exists = "yes" in server.psql(f"SELECT 'yes' FROM pg_database WHERE datname = '{database}'")
            break
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired, AssertionError):
            if time.monotonic() > deadline:
                raise
            print("PostgreSQL avvalgi keskin to'xtashdan keyin tiklanmoqda, kuting...", flush=True)
            pgserver.PostgresServer._instances.clear()
            time.sleep(3)
    if not exists:
        server.psql(f"CREATE DATABASE \"{database}\" ENCODING 'UTF8' TEMPLATE template0")
    return server, server.get_uri(database=database).replace("postgresql://", "postgresql+asyncpg://", 1)
