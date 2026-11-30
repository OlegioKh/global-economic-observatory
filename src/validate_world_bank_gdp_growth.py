
import csv
import math
import sys

from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path


# --------------------------------------------------
# PROJECT SETTINGS
# --------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[1]

CSV_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "world_bank_gdp_growth_1995_2025.csv"
)

EXPECTED_COUNTRIES = {
    "USA", "CHN", "RUS", "FRA", "DEU",
    "ITA", "IND", "EGY", "CAN", "BRA",
    "AUS", "JPN", "KOR", "VNM", "UKR"
}

START_YEAR = 1995
END_YEAR = 2025

EXPECTED_INDICATOR_ID = "GDP_GROWTH"
EXPECTED_INDICATOR_CODE = "NY.GDP.MKTP.KD.ZG"
EXPECTED_UNIT = "%"

REQUIRED_COLUMNS = {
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
}


# --------------------------------------------------
# VALIDATION
# --------------------------------------------------

def main():

    errors = []
    warnings = []

    pair_counts = Counter()
    country_names = defaultdict(set)

    total_rows = 0
    valid_numeric_values = 0

    print("=" * 55)
    print("GLOBAL ECONOMIC OBSERVATORY")
    print("WORLD BANK DATA VALIDATION")
    print("=" * 55)

    if not CSV_FILE.exists():
        print(f"ERROR: File not found: {CSV_FILE}")
        sys.exit(1)

    with CSV_FILE.open(
        mode="r",
        encoding="utf-8-sig",
        newline=""
    ) as file:

        reader = csv.DictReader(file)

        if reader.fieldnames is None:
            print("ERROR: CSV file is empty.")
            sys.exit(1)

        missing_columns = REQUIRED_COLUMNS - set(reader.fieldnames)

        if missing_columns:
            errors.append(
                f"Missing columns: {sorted(missing_columns)}"
            )

        for row_number, row in enumerate(reader, start=2):

            total_rows += 1

            country = (row.get("country_iso3") or "").strip()
            year_text = (row.get("year") or "").strip()
            value_text = (row.get("value") or "").strip()

            # Check country
            if country not in EXPECTED_COUNTRIES:
                errors.append(
                    f"Row {row_number}: Unexpected country {country}"
                )

            # Check year
            try:
                year = int(year_text)

                if not START_YEAR <= year <= END_YEAR:
                    errors.append(
                        f"Row {row_number}: Year outside expected range: {year}"
                    )

                if country in EXPECTED_COUNTRIES:
                    pair_counts[(country, year)] += 1

            except ValueError:
                errors.append(
                    f"Row {row_number}: Invalid year: {year_text}"
                )

            # Check indicator
            if row.get("indicator_id") != EXPECTED_INDICATOR_ID:
                errors.append(
                    f"Row {row_number}: Incorrect indicator ID"
                )

            if row.get("indicator_code") != EXPECTED_INDICATOR_CODE:
                errors.append(
                    f"Row {row_number}: Incorrect World Bank code"
                )

            # Check unit
            if row.get("unit") != EXPECTED_UNIT:
                errors.append(
                    f"Row {row_number}: Incorrect unit"
                )

            # Check numeric value
            if not value_text:
                errors.append(
                    f"Row {row_number}: Missing economic value"
                )
            else:
                try:
                    value = float(value_text)

                    if not math.isfinite(value):
                        errors.append(
                            f"Row {row_number}: Non-finite value"
                        )
                    else:
                        valid_numeric_values += 1

                except ValueError:
                    errors.append(
                        f"Row {row_number}: Invalid numeric value"
                    )

            # Check country names
            if country:
                country_names[country].add(
                    (row.get("country_name") or "").strip()
                )

            # Check source metadata
            if not row.get("source"):
                errors.append(
                    f"Row {row_number}: Missing source"
                )

            if not row.get("source_url"):
                errors.append(
                    f"Row {row_number}: Missing source URL"
                )

            # Check download timestamp
            timestamp = (
                row.get("downloaded_at_utc") or ""
            ).strip()

            try:
                datetime.fromisoformat(
                    timestamp.replace("Z", "+00:00")
                )
            except ValueError:
                errors.append(
                    f"Row {row_number}: Invalid download timestamp"
                )

            # Check publication status
            if not row.get("value_status"):
                warnings.append(
                    f"Row {row_number}: Value status is empty"
                )

    # --------------------------------------------------
    # COUNTRY AND YEAR COVERAGE
    # --------------------------------------------------

    expected_pairs = {
        (country, year)
        for country in EXPECTED_COUNTRIES
        for year in range(START_YEAR, END_YEAR + 1)
    }

    actual_pairs = set(pair_counts)

    missing_pairs = expected_pairs - actual_pairs

    duplicated_pairs = {
        pair: count
        for pair, count in pair_counts.items()
        if count > 1
    }

    found_countries = {
        country for country, _ in actual_pairs
    }

    missing_countries = EXPECTED_COUNTRIES - found_countries

    inconsistent_names = {
        country: names
        for country, names in country_names.items()
        if len(names) > 1
    }

    if missing_pairs:
        errors.append(
            f"Missing country/year combinations: {len(missing_pairs)}"
        )

    if duplicated_pairs:
        errors.append(
            f"Duplicate country/year combinations: {len(duplicated_pairs)}"
        )

    if missing_countries:
        errors.append(
            f"Missing countries: {sorted(missing_countries)}"
        )

    if inconsistent_names:
        errors.append(
            "Inconsistent country names detected"
        )

    if total_rows != len(expected_pairs):
        errors.append(
            f"Expected {len(expected_pairs)} rows, found {total_rows}"
        )

    # --------------------------------------------------
    # FINAL REPORT
    # --------------------------------------------------

    print("\nDATA SUMMARY")
    print("-" * 55)

    print(f"Total rows: {total_rows}")
    print(f"Countries: {len(found_countries)}")
    print(f"Valid numeric values: {valid_numeric_values}")
    print(f"Expected observations: {len(expected_pairs)}")
    print(f"Missing combinations: {len(missing_pairs)}")
    print(f"Duplicate combinations: {len(duplicated_pairs)}")
    print(f"Warnings: {len(warnings)}")

    print("\nVALIDATION RESULTS")
    print("-" * 55)

    if warnings:
        for warning in warnings[:10]:
            print(f"WARNING: {warning}")

    if errors:
        for error in errors[:20]:
            print(f"ERROR: {error}")

        if len(errors) > 20:
            print(f"... and {len(errors) - 20} more errors")

        print("\nQUALITY CHECK: FAILED")
        sys.exit(1)

    print("QUALITY CHECK: PASSED")
    print("All structural checks completed successfully.")


if __name__ == "__main__":
    main()
