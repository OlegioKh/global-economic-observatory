"""Download World Bank real GDP growth for the project's 15 countries.

Output:
    data/raw/world_bank_gdp_growth_1995_2025.csv

Run from the repository root:
    python src/download_world_bank_gdp_growth.py
"""

from __future__ import annotations

import csv
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests

API_BASE = "https://api.worldbank.org/v2"
INDICATOR_CODE = "NY.GDP.MKTP.KD.ZG"
INDICATOR_ID = "GDP_GROWTH"
START_YEAR = 1995
END_YEAR = 2025
PER_PAGE = 2000
TIMEOUT_SECONDS = 60

# ISO-3 codes and fallback labels used by the project.
COUNTRIES: dict[str, str] = {
    "USA": "United States",
    "CHN": "China",
    "RUS": "Russian Federation",
    "FRA": "France",
    "DEU": "Germany",
    "ITA": "Italy",
    "IND": "India",
    "EGY": "Egypt, Arab Rep.",
    "CAN": "Canada",
    "BRA": "Brazil",
    "AUS": "Australia",
    "JPN": "Japan",
    "KOR": "Korea, Rep.",
    "VNM": "Viet Nam",
    "UKR": "Ukraine",
}

OUTPUT_FILE = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "raw"
    / f"world_bank_{INDICATOR_ID.lower()}_{START_YEAR}_{END_YEAR}.csv"
)

CSV_COLUMNS = [
    "country_iso3",
    "country_name",
    "year",
    "indicator_id",
    "indicator_code",
    "indicator_name",
    "value",
    "unit",
    "value_status",
    "observation_status_flag",
    "source",
    "source_url",
    "downloaded_at_utc",
]


def fetch_world_bank_data() -> list[dict[str, Any]]:
    """Fetch every API page for the selected countries and indicator."""
    country_path = ";".join(COUNTRIES.keys())
    url = f"{API_BASE}/country/{country_path}/indicator/{INDICATOR_CODE}"
    params = {
        "date": f"{START_YEAR}:{END_YEAR}",
        "format": "json",
        "per_page": str(PER_PAGE),
        "page": "1",
    }

    session = requests.Session()
    session.headers.update(
        {"User-Agent": "GlobalEconomicObservatory/0.1 (open-source learning project)"}
    )

    try:
        response = session.get(url, params=params, timeout=TIMEOUT_SECONDS)
        response.raise_for_status()
        payload = response.json()
    except requests.RequestException as exc:
        raise RuntimeError(
            "Could not connect to the World Bank API. Check your internet connection "
            f"and try again. Details: {exc}"
        ) from exc
    except ValueError as exc:
        raise RuntimeError("The World Bank API did not return valid JSON.") from exc

    if not isinstance(payload, list) or len(payload) < 2:
        raise RuntimeError(f"Unexpected API response: {payload!r}")

    metadata = payload[0] or {}
    if isinstance(metadata, dict) and metadata.get("message"):
        raise RuntimeError(f"World Bank API message: {metadata['message']}")

    all_records: list[dict[str, Any]] = list(payload[1] or [])
    total_pages = int(metadata.get("pages", 1)) if isinstance(metadata, dict) else 1

    for page in range(2, total_pages + 1):
        params["page"] = str(page)
        try:
            page_response = session.get(url, params=params, timeout=TIMEOUT_SECONDS)
            page_response.raise_for_status()
            page_payload = page_response.json()
        except (requests.RequestException, ValueError) as exc:
            raise RuntimeError(f"Failed to download API page {page}: {exc}") from exc

        if not isinstance(page_payload, list) or len(page_payload) < 2:
            raise RuntimeError(f"Unexpected API response on page {page}: {page_payload!r}")
        all_records.extend(page_payload[1] or [])

    return all_records


def normalize_records(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Create a complete country-year panel, preserving missing values as blanks."""
    observations: dict[tuple[str, int], dict[str, Any]] = {}
    api_country_names: dict[str, str] = {}

    for record in records:
        country_iso3 = str(record.get("countryiso3code") or "").upper()
        if country_iso3 not in COUNTRIES:
            continue

        country_info = record.get("country") or {}
        api_country_name = country_info.get("value")
        if api_country_name:
            api_country_names[country_iso3] = str(api_country_name)

        try:
            year = int(record["date"])
        except (KeyError, TypeError, ValueError):
            continue

        observations[(country_iso3, year)] = record

    downloaded_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    output_rows: list[dict[str, Any]] = []

    for country_iso3, fallback_name in COUNTRIES.items():
        country_name = api_country_names.get(country_iso3, fallback_name)

        for year in range(START_YEAR, END_YEAR + 1):
            record = observations.get((country_iso3, year))
            value = record.get("value") if record else None
            observation_flag = (record.get("obs_status") or "") if record else ""

            if value is None:
                value_status = "Missing"
            elif observation_flag == "F":
                value_status = "Forecast flag (F)"
            else:
                value_status = "Published value; not flagged as forecast"

            indicator_info = (record or {}).get("indicator") or {}
            indicator_name = indicator_info.get("value") or "GDP growth (annual %)"

            output_rows.append(
                {
                    "country_iso3": country_iso3,
                    "country_name": country_name,
                    "year": year,
                    "indicator_id": INDICATOR_ID,
                    "indicator_code": INDICATOR_CODE,
                    "indicator_name": indicator_name,
                    "value": value,
                    "unit": "%",
                    "value_status": value_status,
                    "observation_status_flag": observation_flag,
                    "source": "World Bank - World Development Indicators",
                    "source_url": f"https://data.worldbank.org/indicator/{INDICATOR_CODE}",
                    "downloaded_at_utc": downloaded_at,
                }
            )

    return output_rows


def save_csv(rows: list[dict[str, Any]]) -> None:
    """Write the normalized observations to the repository's raw data folder."""
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

    with OUTPUT_FILE.open("w", newline="", encoding="utf-8-sig") as csv_file:
        writer = csv.DictWriter(csv_file, fieldnames=CSV_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)


def main() -> int:
    print("Global Economic Observatory - World Bank data download")
    print(f"Indicator: {INDICATOR_ID} ({INDICATOR_CODE})")
    print(f"Countries: {len(COUNTRIES)} | Years: {START_YEAR}-{END_YEAR}")
    print("Connecting to the World Bank API...")

    try:
        api_records = fetch_world_bank_data()
        rows = normalize_records(api_records)
        save_csv(rows)
    except RuntimeError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    populated = sum(row["value"] is not None for row in rows)
    missing = len(rows) - populated

    print("\nDownload completed.")
    print(f"Rows written: {len(rows)}")
    print(f"Values available: {populated}")
    print(f"Missing observations: {missing}")
    print(f"CSV file: {OUTPUT_FILE}")
    print("Note: blank values are kept blank; they are not replaced with zero.")
    print("Note: published values may be revised by the World Bank later.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
