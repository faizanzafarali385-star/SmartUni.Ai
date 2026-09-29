# SmartUni.Ai Backend — Makefile
# Run from the backend/ directory.

.PHONY: dev migrate seed train test lint fmt docker docker-clean help

PYTHON := python
UVICORN := uvicorn
ALEMBIC := alembic
PYTEST := pytest
RUFF := ruff

# ── Development server ────────────────────────────────────────────────────────
dev:
	@echo ">>> Starting FastAPI dev server on :8000..."
	$(UVICORN) app.main:app --host 0.0.0.0 --port 8000 --reload

# ── Database migrations ───────────────────────────────────────────────────────
migrate:
	@echo ">>> Running Alembic migrations..."
	$(ALEMBIC) upgrade head

migrate-new:
	@echo ">>> Creating new Alembic migration (autogenerate)..."
	$(ALEMBIC) revision --autogenerate -m "$(MSG)"

migrate-down:
	$(ALEMBIC) downgrade -1

# ── Seed demo data ────────────────────────────────────────────────────────────
seed:
	@echo ">>> Seeding demo data from campusData.ts..."
	$(PYTHON) -m app.seed.seed_demo

# ── Train ML models ───────────────────────────────────────────────────────────
train:
	@echo ">>> Training ML early-warning model..."
	$(PYTHON) scripts/train_models.py

# ── Tests ─────────────────────────────────────────────────────────────────────
test:
	@echo ">>> Running test suite..."
	$(PYTEST) tests/ -v --cov=app --cov-report=term-missing --cov-fail-under=70

test-fast:
	$(PYTEST) tests/ -v -x --no-cov

# ── Linting and formatting ────────────────────────────────────────────────────
lint:
	$(RUFF) check app/ tests/ scripts/
	$(RUFF) format --check app/ tests/ scripts/

fmt:
	$(RUFF) check --fix app/ tests/ scripts/
	$(RUFF) format app/ tests/ scripts/

# ── Docker ────────────────────────────────────────────────────────────────────
docker:
	docker compose up --build -d

docker-clean:
	docker compose down -v --remove-orphans

# ── Help ─────────────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "SmartUni.Ai Backend — Available commands:"
	@echo "  make dev          Start FastAPI dev server with --reload"
	@echo "  make migrate      Run Alembic migrations (alembic upgrade head)"
	@echo "  make migrate-new  Create a new migration (MSG='description')"
	@echo "  make seed         Seed database with demo data from campusData.ts"
	@echo "  make train        Train ML early-warning models"
	@echo "  make test         Run full test suite with coverage"
	@echo "  make lint         Run ruff linter"
	@echo "  make fmt          Auto-fix lint issues and format code"
	@echo "  make docker       docker compose up --build"
	@echo "  make docker-clean docker compose down -v"
	@echo ""
