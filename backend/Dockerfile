FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 SHARED_DIR=/srv/shared
WORKDIR /srv/backend
COPY backend/requirements.lock .
RUN pip install --no-cache-dir -r requirements.lock
COPY shared /srv/shared
COPY backend/alembic.ini ./
COPY backend/migrations ./migrations
COPY backend/app ./app
RUN useradd --system --no-create-home app
USER app
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
