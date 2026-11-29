import os
import time

import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("FMP_API_KEY")
BASE_URL = "https://financialmodelingprep.com/stable"
RETRYABLE_STATUS_CODES = {408, 429, 500, 502, 503, 504}
MAX_RETRIES = 4
MAX_RETRY_DELAY = 60


class FMPRequestError(RuntimeError):
    """FMP request failure with messages safe to write to logs."""


def _retry_delay(response, attempt: int) -> float:
    if response is not None:
        retry_after = response.headers.get("Retry-After")
        if retry_after:
            try:
                return min(float(retry_after), MAX_RETRY_DELAY)
            except ValueError:
                pass
    return min(2 ** attempt, MAX_RETRY_DELAY)


def fetch_daily_prices(symbol, start_date, end_date):
    """Fetch daily OHLCV rows; retry transient errors without exposing the API key."""
    if not API_KEY:
        raise FMPRequestError("ไม่พบ FMP_API_KEY ในไฟล์ .env")

    endpoint = f"{BASE_URL}/historical-price-eod/full"
    params = {
        "symbol": symbol,
        "from": start_date,
        "to": end_date,
        "apikey": API_KEY,
    }

    for attempt in range(MAX_RETRIES + 1):
        response = None
        try:
            response = requests.get(endpoint, params=params, timeout=30)
        except requests.RequestException as exc:
            if attempt >= MAX_RETRIES:
                raise FMPRequestError(
                    f"FMP network error for {symbol} ({type(exc).__name__}) "
                    f"after {MAX_RETRIES} retries"
                ) from None
            time.sleep(_retry_delay(None, attempt))
            continue

        if response.status_code in RETRYABLE_STATUS_CODES:
            if attempt >= MAX_RETRIES:
                raise FMPRequestError(
                    f"FMP HTTP {response.status_code} for {symbol} "
                    f"after {MAX_RETRIES} retries"
                )
            time.sleep(_retry_delay(response, attempt))
            continue

        if response.status_code >= 400:
            hint = " (payment required)" if response.status_code == 402 else ""
            raise FMPRequestError(
                f"FMP HTTP {response.status_code}{hint} for {symbol}"
            )

        try:
            data = response.json()
        except ValueError:
            raise FMPRequestError(f"FMP returned invalid JSON for {symbol}") from None

        if not isinstance(data, list):
            raise FMPRequestError(
                f"FMP returned {type(data).__name__}, expected a list, for {symbol}"
            )
        return data

    raise FMPRequestError(f"FMP request failed for {symbol}")
