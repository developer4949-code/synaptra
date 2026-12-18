# SYNAPTRA

Agentic Decision Intelligence & AI Engineering Platform.

> From governed data to accountable decisions.

SYNAPTRA is evolving from an interface prototype into a real-data decision intelligence workspace. The current React/Vite frontend remains the product shell; the first backend vertical slice is in [backend/](backend/README.md).

## Current implementation

### Frontend
- Vite + React + TypeScript analytical workspace.
- Overview, investigation, catalog, forecast, reports, search, and settings views.
- Existing UI tests in `tests/`.

### Backend — first real-data vertical slice
- FastAPI service with CSV/XLSX upload.
- Dataset schema and data-quality profiling.
- DuckDB-backed dataset tables.
- Deterministic monthly metric comparison and categorical driver decomposition.
- Persisted dataset metadata and investigation records using SQLite.
- Docker packaging and API tests.

The backend is not yet wired into the React screens. The existing frontend still contains prototype/demo interactions and synthetic display values. Do not interpret the dashboard's sample figures as measurements from uploaded data.

## Run the frontend

```bash
npm ci
npm run dev
```

## Run the backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API docs: http://localhost:8000/docs

Or run the backend with Docker from the `backend/` directory:

```bash
docker compose up --build
```

## Backend endpoints

- `GET /health`
- `POST /api/datasets` — multipart field `file`; accepts CSV and XLSX.
- `GET /api/datasets`
- `GET /api/datasets/{id}/profile`
- `POST /api/investigations` — JSON body with `dataset_id` and `question`.
- `GET /api/investigations/{id}`

The investigation engine performs the numeric calculations in DuckDB. The LLM is deliberately not the source of truth for numerical analysis; LLM explanation, LangGraph orchestration, guarded natural-language-to-SQL, and Qdrant retrieval are future milestones.

## Product thesis

The primary loop is:

```text
Ask → Investigate → Verify → Decide → Monitor
```

The data engine calculates. The ML engine predicts. The agent orchestrates. The LLM explains. The evidence ledger records.

## Roadmap

1. **Real data foundation** — upload, validation, profiling, dataset versions, persistence. Backend MVP started; frontend integration and stronger validation remain.
2. **Analytics engine** — KPI comparisons, segmentation, statistics, anomaly detection, reproducible driver analysis.
3. **Predictive intelligence** — forecasts, baselines, backtesting, confidence intervals.
4. **Agentic AI** — LangGraph workflows, guarded SQL planning, evidence-grounded explanations, human review.
5. **Decision Passport** — persistent evidence, model lineage, approvals, ownership, outcome feedback.
6. **Production engineering** — authentication, workspace isolation, managed storage, observability, security, and deployment hardening.

## Important limitations

The current backend is a single-instance local MVP. DuckDB and SQLite files must live on a persistent mounted volume; do not scale it horizontally or expose it to sensitive data before authentication, tenant isolation, and deployment hardening. XLSX currently reads the first worksheet. The frontend/backend integration is still pending.
