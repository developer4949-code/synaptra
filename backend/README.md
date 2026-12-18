# SYNAPTRA API

FastAPI service for the first real-data vertical slice: CSV/XLSX ingestion, dataset profiling, DuckDB-backed monthly analysis, and persisted investigation records.

## Run locally

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API docs: http://localhost:8000/docs

Or run with Docker:

```bash
docker compose up --build
```

## Endpoints

- `GET /health`
- `POST /api/datasets` — multipart field `file`; accepts CSV and XLSX, up to 25 MB by default.
- `GET /api/datasets`
- `GET /api/datasets/{id}/profile`
- `POST /api/investigations` — JSON: `{"dataset_id":"…","question":"Why did revenue change?"}`
- `GET /api/investigations/{id}`

An investigation compares the latest two monthly periods using a detected date column and numeric measure. It returns the aggregate calculation, a reproducible SQL statement, and the largest segment movements across categorical columns. The arithmetic is performed by DuckDB; an LLM is not used to invent figures or explanations.

## Important limitations

- This is a local/single-instance MVP. DuckDB and SQLite files live on the mounted data volume; do not run multiple API replicas against the same files.
- XLSX currently reads the first worksheet only.
- Monthly comparisons require at least two periods and a detectable date column plus numeric measure.
- The API does not yet authenticate users or isolate workspaces. Do not expose it publicly with sensitive data until authentication, authorization, tenant isolation, and deployment storage are implemented.
- Uploads are limited by `SYNAPTRA_MAX_UPLOAD_BYTES`; configure CORS with `SYNAPTRA_CORS_ORIGINS`.
