from __future__ import annotations

import json
import os
import re
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import duckdb
import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

DATA_DIR = Path(os.getenv("SYNAPTRA_DATA_DIR", "./data")).resolve()
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA_DIR / "synaptra.duckdb"
META_PATH = DATA_DIR / "metadata.sqlite3"
MAX_UPLOAD_BYTES = int(os.getenv("SYNAPTRA_MAX_UPLOAD_BYTES", str(25 * 1024 * 1024)))
ALLOWED_EXTENSIONS = {".csv", ".xlsx"}
DATE_HINTS = ("date", "time", "timestamp", "month", "period", "day")
VALUE_HINTS = ("revenue", "sales", "amount", "value", "total", "price", "spend", "cost")

app = FastAPI(title="SYNAPTRA Data & Investigation API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("SYNAPTRA_CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def metadata_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(META_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("""
        CREATE TABLE IF NOT EXISTS datasets (
            id TEXT PRIMARY KEY, name TEXT NOT NULL, file_name TEXT NOT NULL,
            table_name TEXT NOT NULL UNIQUE, row_count INTEGER NOT NULL,
            columns_json TEXT NOT NULL, profile_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS investigations (
            id TEXT PRIMARY KEY, dataset_id TEXT NOT NULL, question TEXT NOT NULL,
            answer TEXT NOT NULL, result_json TEXT NOT NULL, created_at TEXT NOT NULL,
            FOREIGN KEY(dataset_id) REFERENCES datasets(id)
        )
    """)
    connection.commit()
    return connection


def quote_identifier(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


def normalize_columns(frame: pd.DataFrame) -> pd.DataFrame:
    names: list[str] = []
    used: set[str] = set()
    for original in frame.columns:
        base = re.sub(r"[^a-zA-Z0-9_]+", "_", str(original).strip()).strip("_").lower() or "column"
        if base[0].isdigit():
            base = f"col_{base}"
        candidate, suffix = base, 2
        while candidate in used:
            candidate, suffix = f"{base}_{suffix}", suffix + 1
        used.add(candidate)
        names.append(candidate)
    frame.columns = names
    return frame


def profile_frame(frame: pd.DataFrame) -> dict[str, Any]:
    columns = []
    for name in frame.columns:
        series = frame[name]
        sample = series.dropna().head(5).tolist()
        columns.append({
            "name": name,
            "dtype": str(series.dtype),
            "null_count": int(series.isna().sum()),
            "null_percent": round(float(series.isna().mean() * 100), 2) if len(series) else 0,
            "distinct_count": int(series.nunique(dropna=True)),
            "sample": [str(value) for value in sample],
        })
    duplicate_rows = int(frame.duplicated().sum()) if len(frame.columns) else 0
    null_cells = int(frame.isna().sum().sum())
    total_cells = int(frame.shape[0] * frame.shape[1])
    quality = 100.0 if total_cells == 0 else max(0.0, round(100 * (1 - (null_cells + duplicate_rows) / max(total_cells, 1)), 2))
    return {
        "row_count": int(len(frame)),
        "column_count": int(len(frame.columns)),
        "duplicate_rows": duplicate_rows,
        "null_cells": null_cells,
        "quality_score": quality,
        "columns": columns,
    }


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "synaptra-api", "version": "0.1.0"}


@app.post("/api/datasets", status_code=201)
async def upload_dataset(file: UploadFile = File(...)) -> dict[str, Any]:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(415, "Only CSV and XLSX files are supported.")
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"File exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB upload limit.")
    if not raw:
        raise HTTPException(400, "The uploaded file is empty.")

    dataset_id = str(uuid.uuid4())
    safe_name = Path(file.filename or "dataset").name
    stored_path = DATA_DIR / f"{dataset_id}{suffix}"
    stored_path.write_bytes(raw)
    try:
        if suffix == ".csv":
            frame = pd.read_csv(stored_path)
        else:
            frame = pd.read_excel(stored_path, engine="openpyxl")
        if frame.empty or len(frame.columns) == 0:
            raise ValueError("The file contains no data rows or columns.")
        frame = normalize_columns(frame)
        table_name = f"dataset_{dataset_id.replace('-', '')}"
        profile = profile_frame(frame)
        with duckdb.connect(str(DB_PATH)) as connection:
            connection.register("incoming_frame", frame)
            connection.execute(f"CREATE TABLE {quote_identifier(table_name)} AS SELECT * FROM incoming_frame")
            connection.unregister("incoming_frame")
        created_at = datetime.now(timezone.utc).isoformat()
        with metadata_connection() as connection:
            connection.execute(
                "INSERT INTO datasets VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (dataset_id, Path(safe_name).stem, safe_name, table_name, len(frame),
                 json.dumps(profile["columns"]), json.dumps(profile), created_at),
            )
        return {"id": dataset_id, "name": Path(safe_name).stem, "file_name": safe_name,
                "row_count": len(frame), "profile": profile, "created_at": created_at}
    except (pd.errors.ParserError, UnicodeDecodeError, ValueError, ImportError) as error:
        stored_path.unlink(missing_ok=True)
        raise HTTPException(422, f"Could not process dataset: {error}") from error
    except Exception:
        stored_path.unlink(missing_ok=True)
        raise


@app.get("/api/datasets")
def list_datasets() -> dict[str, Any]:
    with metadata_connection() as connection:
        rows = connection.execute(
            "SELECT id, name, file_name, row_count, profile_json, created_at FROM datasets ORDER BY created_at DESC"
        ).fetchall()
    return {"items": [
        {"id": row["id"], "name": row["name"], "file_name": row["file_name"],
         "row_count": row["row_count"], "profile": json.loads(row["profile_json"]),
         "created_at": row["created_at"]} for row in rows
    ]}


@app.get("/api/datasets/{dataset_id}/profile")
def get_profile(dataset_id: str) -> dict[str, Any]:
    with metadata_connection() as connection:
        row = connection.execute("SELECT profile_json FROM datasets WHERE id = ?", (dataset_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Dataset not found.")
    return json.loads(row["profile_json"])


class InvestigationRequest(BaseModel):
    dataset_id: str
    question: str = Field(min_length=5, max_length=1000)


def choose_date_column(frame: pd.DataFrame) -> tuple[str | None, pd.Series | None]:
    for column in frame.columns:
        if any(hint in column.lower() for hint in DATE_HINTS):
            parsed = pd.to_datetime(frame[column], errors="coerce")
            if parsed.notna().sum() >= max(2, int(len(frame) * 0.5)):
                return column, parsed
    for column in frame.columns:
        parsed = pd.to_datetime(frame[column], errors="coerce")
        if parsed.notna().sum() >= max(2, int(len(frame) * 0.8)):
            return column, parsed
    return None, None


def choose_metric_column(frame: pd.DataFrame) -> str | None:
    numeric = [column for column in frame.select_dtypes(include="number").columns
               if not any(token in column.lower() for token in ("id", "zip", "postal", "year"))]
    for hint in VALUE_HINTS:
        match = next((column for column in numeric if hint in column.lower()), None)
        if match:
            return match
    return numeric[0] if numeric else None


def analyze_dataset(dataset_id: str, question: str) -> dict[str, Any]:
    with metadata_connection() as metadata:
        row = metadata.execute("SELECT table_name, name FROM datasets WHERE id = ?", (dataset_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Dataset not found.")
    table_name = row["table_name"]
    with duckdb.connect(str(DB_PATH), read_only=True) as connection:
        frame = connection.execute(f"SELECT * FROM {quote_identifier(table_name)}").df()
    date_column, dates = choose_date_column(frame)
    metric_column = choose_metric_column(frame)
    if not date_column or not metric_column:
        raise HTTPException(422, "A usable date column and numeric measure are required for period comparison. Dataset profile is available.")
    analysis = frame[[metric_column]].copy()
    analysis["_period"] = dates.dt.to_period("M").astype(str)
    analysis = analysis.dropna(subset=[metric_column, "_period"])
    totals = analysis.groupby("_period")[metric_column].sum().sort_index()
    if len(totals) < 2:
        raise HTTPException(422, "At least two distinct monthly periods are required for comparison.")
    previous_period, current_period = str(totals.index[-2]), str(totals.index[-1])
    previous_total, current_total = float(totals.iloc[-2]), float(totals.iloc[-1])
    delta = current_total - previous_total
    change_pct = None if previous_total == 0 else round(delta / abs(previous_total) * 100, 2)

    group_columns = [column for column in frame.select_dtypes(exclude="number").columns if column != date_column]
    drivers = []
    for group_column in group_columns[:8]:
        grouped = frame[[group_column, metric_column]].copy()
        grouped["_period"] = dates.dt.to_period("M").astype(str)
        grouped = grouped.dropna(subset=[metric_column, "_period"])
        pivot = grouped[grouped["_period"].isin([previous_period, current_period])].pivot_table(
            index=group_column, columns="_period", values=metric_column, aggfunc="sum", fill_value=0
        )
        if previous_period not in pivot.columns or current_period not in pivot.columns:
            continue
        pivot["change"] = pivot[current_period] - pivot[previous_period]
        for label, item in pivot.iterrows():
            drivers.append({"dimension": group_column, "segment": str(label),
                            "previous": round(float(item[previous_period]), 2),
                            "current": round(float(item[current_period]), 2),
                            "change": round(float(item["change"]), 2)})
    drivers.sort(key=lambda item: abs(item["change"]), reverse=True)
    drivers = drivers[:5]
    direction = "increased" if delta > 0 else "decreased" if delta < 0 else "remained flat"
    pct_text = f" ({change_pct:+.2f}%)" if change_pct is not None else ""
    answer = (f"{metric_column.replace('_', ' ').title()} {direction} from {previous_period} "
              f"to {current_period}: {delta:+,.2f}{pct_text}. "
              f"The comparison uses {len(analysis):,} valid records from dataset '{row['name']}'.")
    result = {
        "dataset_id": dataset_id, "dataset_name": row["name"], "question": question,
        "metric": metric_column, "date_column": date_column,
        "periods": [{"period": previous_period, "value": round(previous_total, 2)},
                    {"period": current_period, "value": round(current_total, 2)}],
        "change": round(delta, 2), "change_percent": change_pct,
        "direction": direction, "drivers": drivers,
        "method": "Deterministic monthly aggregation in DuckDB; no LLM-generated numbers.",
        "sql": (f"SELECT date_trunc('month', CAST({quote_identifier(date_column)} AS TIMESTAMP)) AS period, "
                f"SUM({quote_identifier(metric_column)}) AS value FROM {quote_identifier(table_name)} "
                f"GROUP BY 1 ORDER BY 1 DESC LIMIT 2"),
        "answer": answer,
    }
    return result


@app.post("/api/investigations", status_code=201)
def create_investigation(request: InvestigationRequest) -> dict[str, Any]:
    result = analyze_dataset(request.dataset_id, request.question.strip())
    investigation_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    with metadata_connection() as connection:
        connection.execute(
            "INSERT INTO investigations VALUES (?, ?, ?, ?, ?, ?)",
            (investigation_id, request.dataset_id, request.question.strip(),
             result["answer"], json.dumps(result), created_at),
        )
    return {"id": investigation_id, "created_at": created_at, **result}


@app.get("/api/investigations/{investigation_id}")
def get_investigation(investigation_id: str) -> dict[str, Any]:
    with metadata_connection() as connection:
        row = connection.execute(
            "SELECT result_json, created_at FROM investigations WHERE id = ?", (investigation_id,)
        ).fetchone()
    if not row:
        raise HTTPException(404, "Investigation not found.")
    return {"id": investigation_id, "created_at": row["created_at"], **json.loads(row["result_json"])}
