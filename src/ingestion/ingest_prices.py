import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from ingestion.fmp_client import fetch_daily_prices

SYMBOLS = ["AAPL", "MSFT", "NVDA", "AMD","MU", "TSM", "GOOGL", "META"]
START_DATE = "1900-01-01"
END_DATE = date.today().isoformat()
MAX_RECORDS_PER_REQUEST = 5000
OVERLAP_DAYS = 7

RAW_DIR = Path("data/raw/fmp")
STATE_PATH = Path("data/state/fmp_ingestion.json")
RUNS_DIR = Path("data/ingestion_runs")


def _write_json_atomic(path: Path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    temporary.replace(path)


def _load_state() -> dict:
    if not STATE_PATH.exists():
        return {"symbols": {}}
    with STATE_PATH.open(encoding="utf-8") as f:
        state = json.load(f)
    if not isinstance(state, dict) or not isinstance(state.get("symbols"), dict):
        raise ValueError(f"รูปแบบสถานะ ingestion ไม่ถูกต้อง: {STATE_PATH}")
    return state


def _start_date_for(symbol: str, state: dict) -> str:
    saved = state["symbols"].get(symbol, {})
    last_successful_date = saved.get("last_successful_date")
    has_raw_history = any(RAW_DIR.glob(f"{symbol}_*.json"))
    if not last_successful_date or not has_raw_history:
        return START_DATE

    overlap_start = date.fromisoformat(last_successful_date) - timedelta(days=OVERLAP_DAYS)
    return max(date.fromisoformat(START_DATE), overlap_start).isoformat()


def _fetch_complete_range(symbol: str, start_text: str, end_text: str) -> list:
    data = fetch_daily_prices(symbol, start_text, end_text)
    if len(data) < MAX_RECORDS_PER_REQUEST:
        return data

    start = date.fromisoformat(start_text)
    end = date.fromisoformat(end_text)
    if start >= end:
        raise RuntimeError(
            f"FMP returned {len(data)} records for one day of {symbol}; "
            "cannot split this capped response safely"
        )

    midpoint = start + (end - start) // 2
    right_start = midpoint + timedelta(days=1)
    print(f"[SPLIT] {symbol}: {start}..{end} reached the 5,000-row limit")
    return (
        _fetch_complete_range(symbol, start.isoformat(), midpoint.isoformat())
        + _fetch_complete_range(symbol, right_start.isoformat(), end.isoformat())
    )


def _deduplicate_rows(symbol: str, rows: list) -> list:
    by_date = {}
    for row in rows:
        if not isinstance(row, dict) or "date" not in row:
            raise ValueError(f"FMP returned a row without a date for {symbol}")
        try:
            row_date = date.fromisoformat(str(row["date"])).isoformat()
        except ValueError:
            raise ValueError(f"FMP returned an invalid date for {symbol}") from None
        by_date[row_date] = row
    return [by_date[key] for key in sorted(by_date)]


def main():
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    state = _load_state()
    started_at = datetime.now(timezone.utc)
    run_id = started_at.strftime("%Y%m%dT%H%M%S%fZ")
    manifest_path = RUNS_DIR / f"{run_id}.json"
    manifest = {
        "run_id": run_id,
        "status": "running",
        "started_at": started_at.isoformat(),
        "ended_at": None,
        "symbols": [],
    }
    failures = []

    for symbol in SYMBOLS:
        from_date = _start_date_for(symbol, state)
        result = {
            "symbol": symbol,
            "status": "running",
            "from": from_date,
            "to": END_DATE,
        }
        try:
            rows = _deduplicate_rows(
                symbol, _fetch_complete_range(symbol, from_date, END_DATE)
            )
            if not rows:
                raise ValueError(f"ไม่พบข้อมูลของ {symbol} ในช่วงที่ร้องขอ")

            file_path = RAW_DIR / f"{symbol}_{from_date}_{END_DATE}.json"
            _write_json_atomic(file_path, rows)

            completed_at = datetime.now(timezone.utc).isoformat()
            state["symbols"][symbol] = {
                "last_successful_date": END_DATE,
                "last_completed_at": completed_at,
                "file": str(file_path),
            }
            _write_json_atomic(STATE_PATH, state)

            result.update({
                "status": "success",
                "records": len(rows),
                "first_data_date": rows[0]["date"],
                "last_data_date": rows[-1]["date"],
                "file": str(file_path),
                "completed_at": completed_at,
            })
            print(f"[OK]   {symbol}: {len(rows)} records -> {file_path}")
        except Exception as exc:
            result.update({
                "status": "failed",
                "error": f"{type(exc).__name__}: {exc}",
                "completed_at": datetime.now(timezone.utc).isoformat(),
            })
            failures.append(symbol)
            print(f"[FAIL] {symbol}: {exc}")

        manifest["symbols"].append(result)
        _write_json_atomic(manifest_path, manifest)

    manifest["status"] = "failed" if failures else "success"
    manifest["ended_at"] = datetime.now(timezone.utc).isoformat()
    manifest["failed_symbols"] = failures
    _write_json_atomic(manifest_path, manifest)

    print(f"[RUN] ingestion manifest -> {manifest_path}")
    if failures:
        raise RuntimeError(
            f"Ingestion incomplete for {failures}; successful symbols are saved. "
            f"Rerun to retry failed symbols. Manifest: {manifest_path}"
        )


if __name__ == "__main__":
    main()
