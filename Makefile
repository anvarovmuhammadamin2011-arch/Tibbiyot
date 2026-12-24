.PHONY: up down logs demo test lint types

up:
	docker compose up -d --build --wait db redis api worker beat web

down:
	docker compose down

logs:
	docker compose logs -f api

demo:
	docker compose exec api python -m app.cli seed-demo

test:
	cd backend && python -m pytest -q --cov=app
	cd web && npm test

lint:
	cd backend && ruff check . && ruff format --check .
	cd web && npx tsc --noEmit

types:
	cd backend && python -m app.cli openapi openapi.json
	cd web && npm run types
