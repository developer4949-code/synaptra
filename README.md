# SYNAPTRA

Agentic Decision Intelligence & AI Engineering Platform.

> From governed data to accountable decisions.

SYNAPTRA’s product direction is defined in [docs/SYNAPTRA-VISION.md](docs/SYNAPTRA-VISION.md).

## Current implementation

The working application is a Vite + React prototype. It currently includes the Overview, Investigations, Data catalog with lazy-loaded previews, Forecasts, Reports, Search, Workspace settings, CSV/XLSX upload flow, time-aware Dabi greeting, and in-session decision actions. The UI workflows are covered by Vitest and React Testing Library tests.

Run it with:

```bash
npm install
npm run dev
```

Run verification with `npm test` and create a production build with `npm run build`.

Synthetic ingestion files are available in `test-data/`:

- `synaptra-test-data.xlsx` — five related sheets including retail and loan data
- `fraud-alerts.csv` — banking-style fraud events
- `branch-performance.csv` — monthly branch performance

These files contain synthetic data only.

## Product thesis

SYNAPTRA answers business questions by running real analysis first and using AI only to explain, connect, and communicate the resulting evidence.

The primary loop is:

```text
Ask → Investigate → Verify → Decide → Monitor
```

## MVP scope

The first release is intentionally focused on one user journey: explain a change in a business KPI.

| Area | MVP decision |
| --- | --- |
| Data sources | CSV/XLSX upload; PostgreSQL connector next |
| Warehouse | PostgreSQL with dataset snapshots |
| Processing | Polars/Pandas profiling, cleaning, typed tables |
| Analytics | KPI comparison, segmentation, correlation, anomaly detection |
| Prediction | One revenue forecast and one churn model |
| AI | Natural-language question planner with guarded SQL generation |
| Evidence | Query, metric, chart, model output, and source row references |
| UX | Overview, Investigation workspace, Data catalog, Reports |

## Product architecture

```text
Next.js application
        │
FastAPI API ──────────────── PostgreSQL metadata + warehouse
        │                               │
LangGraph investigation graph            Qdrant context index
        │
Profiler → SQL analyst → statistics → forecast → evidence ledger → narrator
```

Every investigation produces an immutable run record containing the question, plan, SQL, inputs, calculations, model version, evidence references, and final recommendation.

## Core screens

1. **Overview** — current KPI health, active alerts, and recent investigations.
2. **Investigation** — question composer, live step timeline, driver analysis, and evidence drawer.
3. **Data catalog** — connected datasets, schema, quality score, freshness, and lineage.
4. **Forecasts** — forecast, confidence band, backtest quality, and assumptions.
5. **Reports** — saved decision briefs with citations and export.

## Visual direction

Dark analytical workspace with warm amber as the decision/action accent, blue for data, green for positive movement, and red reserved for risk. Dense enough for analysts, calm enough for executives. The interface should make provenance visible without making the user read logs.

## First milestone

Build a clickable vertical slice using one retail dataset:

1. Upload sales, customers, products, and inventory files.
2. Profile and load them into PostgreSQL.
3. Ask “Why did revenue decrease this month?”
4. Generate a reproducible investigation with three drivers.
5. Show the result as a decision brief with evidence links.

The current product direction is documented in `docs/PRODUCT-DESIGN.md`.
