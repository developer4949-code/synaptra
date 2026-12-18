import io
import uuid

import pandas as pd
from fastapi.testclient import TestClient

from app import main


def client_for_test(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "test.duckdb")
    monkeypatch.setattr(main, "META_PATH", tmp_path / "metadata.sqlite3")
    return TestClient(main.app)


def test_health(tmp_path, monkeypatch):
    client = client_for_test(tmp_path, monkeypatch)
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_upload_profile_and_investigation(tmp_path, monkeypatch):
    client = client_for_test(tmp_path, monkeypatch)
    csv = (
        "order_date,region,revenue\n"
        "2026-01-03,West,100\n"
        "2026-01-15,East,150\n"
        "2026-02-02,West,80\n"
        "2026-02-18,East,120\n"
    )
    uploaded = client.post(
        "/api/datasets",
        files={"file": ("sales.csv", io.BytesIO(csv.encode()), "text/csv")},
    )
    assert uploaded.status_code == 201
    dataset = uploaded.json()
    assert dataset["row_count"] == 4
    assert dataset["profile"]["column_count"] == 3

    profile = client.get(f"/api/datasets/{dataset['id']}/profile")
    assert profile.status_code == 200
    assert profile.json()["row_count"] == 4

    investigation = client.post(
        "/api/investigations",
        json={"dataset_id": dataset["id"], "question": "Why did revenue change?"},
    )
    assert investigation.status_code == 201
    result = investigation.json()
    assert result["periods"] == [
        {"period": "2026-01", "value": 250.0},
        {"period": "2026-02", "value": 200.0},
    ]
    assert result["change"] == -50.0
    assert result["direction"] == "decreased"
    assert result["sql"].startswith("SELECT date_trunc")
    assert client.get(f"/api/investigations/{result['id']}").status_code == 200


def test_rejects_unsupported_file(tmp_path, monkeypatch):
    client = client_for_test(tmp_path, monkeypatch)
    response = client.post(
        "/api/datasets",
        files={"file": ("notes.txt", io.BytesIO(b"hello"), "text/plain")},
    )
    assert response.status_code == 415


def test_investigation_requires_existing_dataset(tmp_path, monkeypatch):
    client = client_for_test(tmp_path, monkeypatch)
    response = client.post(
        "/api/investigations",
        json={"dataset_id": str(uuid.uuid4()), "question": "Why did revenue change?"},
    )
    assert response.status_code == 404
