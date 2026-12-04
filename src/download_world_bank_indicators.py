
"""
Download all approved World Bank indicators for Global Economic Observatory.

Period: 1995-2025
Countries: 15
Indicators: 5
Additional aggregate: WLD (World GDP)

Output:
    data/raw/world_bank_indicators_1995_2025.csv

Run from the repository root:
    py -3.11 src/download_world_bank_indicators.py
"""

from __future__ import annotations

import csv
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests


# --------------------------------------------------
# PROJECT SETTINGS
# --------------------------------------------------

API_BASE = "https://api.worldbank.org/v2"

START_YEAR = 1995
END_YEAR = 2025

PER_PAGE = 2000
TIMEOUT_SECONDS = 60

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

WORLD_CODE = "WLD"
WORLD_NAME = "World"

INDICATORS: dict[str, dict[str, str]] = {
    "NY.GDP.MKTP.CD": {
        "id": "GDP_CURRENT_USD",
        "name": "GDP (current US$)",
        "unit": "Current US$",
    },
    "NY.GDP.MKTP.KD.ZG": {
        "id": "GDP_GROWTH",
        "name": "GDP growth (annual %)",
        "unit": "%",
    },
    "NY.GDP.MKTP.KD": {
        "id": "GDP_CONSTANT_2015_USD",
        "name": "GDP (constant 2015 US$)",
        "unit": "Constant 2015 US$",
    },
    "NY.GDP.PCAP.PP.KD": {
        "id": "GDP_PER_CAPITA_PPP",
        "name": "GDP per capita, PPP (constant 2021 international $)",
        "unit": "Constant 2021 international $",
    },
    "SP.POP.TOTL": {
        "id": "POPULATION",
        "name": "Population, total",
        "unit": "Persons",
    },
}

OUTPUT_FILE = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "raw"
    / f"world_bank_indicators_{START_YEAR}_{END_YEAR}.csv"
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


# --------------------------------------------------
# API CLIENT
# --------------------------------------------------

def create_session() -> requests.Session:
    """Create an HTTP session with project identification."""

    session = requests.Session()

    session.headers.update({
        "User-Agent": (
            "GlobalEconomicObservatory/1.0 "
            "(open-source economic research project)"
        )
    })

    return session


def fetch_world_bank_data(
    session: requests.Session,
    country_codes: list[str],
    indicator_code: str,
) -> list[dict[str, Any]]:
    """Download all API pages for selected countries and indicator."""

    country_path = ";".join(country_codes)

    url = (
        f"{API_BASE}/country/{country_path}/indicator/"
        f"{indicator_code}"
    )

    params = {
        "date": f"{START_YEAR}:{END_YEAR}",
        "format": "json",
        "per_page": str(PER_PAGE),
        "page": "1",
    }

    try:
        response = session.get(
            url,
            params=params,
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        payload = response.json()

    except requests.RequestException as exc:
        raise RuntimeError(
            f"API request failed for {indicator_code}: {exc}"
        ) from exc

    except ValueError as exc:
        raise RuntimeError(
            f"Invalid JSON response for {indicator_code}"
        ) from exc

    if not isinstance(payload, list) or len(payload) < 2:
        raise RuntimeError(
            f"Unexpected API response for {indicator_code}: {payload!r}"
        )

    metadata = payload[0] or {}

    if metadata.get("message"):
        raise RuntimeError(
            f"World Bank API error: {metadata['message']}"
        )

    records = list(payload[1] or [])

    total_pages = int(metadata.get("pages", 1))

    for page in range(2, total_pages + 1):

        params["page"] = str(page)

        try:
            page_response = session.get(
                url,
                params=params,
                timeout=TIMEOUT_SECONDS,
            )
            page_response.raise_for_status()
            page_payload = page_response.json()

        except (requests.RequestException, ValueError) as exc:
            raise RuntimeError(
                f"Failed to download page {page} "
                f"for {indicator_code}: {exc}"
            ) from exc

        if not isinstance(page_payload, list) or len(page_payload) < 2:
            raise RuntimeError(
                f"Unexpected response on page {page}"
            )

        records.extend(page_payload[1] or [])

    return records


# --------------------------------------------------
# DATA NORMALIZATION
# --------------------------------------------------

def normalize_records(
    records: list[dict[str, Any]],
    indicator_code: str,
    downloaded_at: str,
    include_world: bool = False,
) -> list[dict[str, Any]]:
    """Normalize API records into a complete country-year panel."""

    indicator = INDICATORS[indicator_code]

    expected_countries = dict(COUNTRIES)

    if include_world:
        expected_countries[WORLD_CODE] = WORLD_NAME

    observations: dict[tuple[str, int], dict[str, Any]] = {}

    api_country_names: dict[str, str] = {}

    for record in records:

        country_iso3 = str(
            record.get("countryiso3code") or ""
        ).upper()

        if country_iso3 not in expected_countries:
            continue

        country_info = record.get("country") or {}

        api_country_name = country_info.get("value")

        if api_country_name:
            api_country_names[country_iso3] = str(
                api_country_name
            )

        try:
            year = int(record["date"])
        except (KeyError, TypeError, ValueError):
            continue

        if not START_YEAR <= year <= END_YEAR:
            continue

        key = (country_iso3, year)

        if key in observations:
            raise RuntimeError(
                f"Duplicate API observation: "
                f"{country_iso3}, {year}, {indicator_code}"
            )

        observations[key] = record

    output_rows = []

    for country_iso3, fallback_name in expected_countries.items():

        country_name = api_country_names.get(
            country_iso3,
            fallback_name,
        )

        for year in range(START_YEAR, END_YEAR + 1):

            record = observations.get(
                (country_iso3, year)
            )

            value = (
                record.get("value")
                if record is not None
                else None
            )

            observation_flag = (
                record.get("obs_status") or ""
                if record is not None
                else ""
            )

            if record is None:
                value_status = "Missing API observation"

            elif value is None:
                value_status = "Missing value"

            elif observation_flag:
                value_status = (
                    f"Published value; flag: {observation_flag}"
                )

            else:
                value_status = "Published value"

            output_rows.append({
                "country_iso3": country_iso3,
                "country_name": country_name,
                "year": year,
                "indicator_id": indicator["id"],
                "indicator_code": indicator_code,
                "indicator_name": indicator["name"],
                "value": value,
                "unit": indicator["unit"],
                "value_status": value_status,
                "observation_status_flag": observation_flag,
                "source": "World Bank - World Development Indicators",
                "source_url": (
                    f"https://data.worldbank.org/indicator/"
                    f"{indicator_code}"
                ),
                "downloaded_at_utc": downloaded_at,
            })

    return output_rows


# --------------------------------------------------
# CSV EXPORT
# --------------------------------------------------

def save_csv(rows: list[dict[str, Any]]) -> None:
    """Save normalized observations to CSV."""

    OUTPUT_FILE.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    with OUTPUT_FILE.open(
        mode="w",
        newline="",
        encoding="utf-8-sig",
    ) as csv_file:

        writer = csv.DictWriter(
            csv_file,
            fieldnames=CSV_COLUMNS,
        )

        writer.writeheader()
        writer.writerows(rows)


# --------------------------------------------------
# MAIN
# --------------------------------------------------

def main() -> int:

    print("=" * 70)
    print("GLOBAL ECONOMIC OBSERVATORY")
    print("WORLD BANK UNIVERSAL DATA DOWNLOAD")
    print("=" * 70)

    print(f"Countries: {len(COUNTRIES)}")
    print(f"Indicators: {len(INDICATORS)}")
    print(f"Period: {START_YEAR}-{END_YEAR}")

    downloaded_at = datetime.now(
        timezone.utc
    ).isoformat(timespec="seconds")

    all_rows = []

    try:

        with create_session() as session:

            for indicator_code, indicator_info in INDICATORS.items():

                print("\n" + "-" * 70)
                print(
                    f"Downloading: {indicator_info['name']}"
                )
                print(f"Code: {indicator_code}")

                country_codes = list(COUNTRIES.keys())

                include_world = (
                    indicator_code == "NY.GDP.MKTP.CD"
                )

                if include_world:
                    country_codes.append(WORLD_CODE)

                api_records = fetch_world_bank_data(
                    session,
                    country_codes,
                    indicator_code,
                )

                rows = normalize_records(
                    records=api_records,
                    indicator_code=indicator_code,
                    downloaded_at=downloaded_at,
                    include_world=include_world,
                )

                available = sum(
                    row["value"] is not None
                    for row in rows
                )

                missing = len(rows) - available

                print(f"Rows: {len(rows)}")
                print(f"Available values: {available}")
                print(f"Missing values: {missing}")

                all_rows.extend(rows)

        save_csv(all_rows)

    except (RuntimeError, OSError) as exc:

        print(f"\nERROR: {exc}", file=sys.stderr)

        return 1

    total_available = sum(
        row["value"] is not None
        for row in all_rows
    )

    total_missing = len(all_rows) - total_available

    print("\n" + "=" * 70)
    print("DOWNLOAD COMPLETED")
    print("=" * 70)

    print(f"Total rows: {len(all_rows)}")
    print(f"Available values: {total_available}")
    print(f"Missing values: {total_missing}")
    print(f"Output file: {OUTPUT_FILE}")

    print(
        "\nMissing values remain blank. "
        "They are never replaced with zero."
    )

    print(
        "World aggregate WLD is included only "
        "for GDP current US$."
    )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
