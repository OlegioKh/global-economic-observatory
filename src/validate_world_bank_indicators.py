
import csv
import math
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

ROOT_DIR = Path(__file__).resolve().parent.parent

INPUT_FILE = (
    ROOT_DIR
    / "data"
    / "raw"
    / "world_bank_indicators_1995_2025.csv"
)

START_YEAR = 1995
END_YEAR = 2025

COUNTRIES = {
    "USA", "CHN", "RUS", "FRA", "DEU",
    "ITA", "IND", "EGY", "CAN", "BRA",
    "AUS", "JPN", "KOR", "VNM", "UKR"
}

WORLD_CODE = "WLD"

INDICATORS = {
    "NY.GDP.MKTP.CD": {
        "id": "GDP_CURRENT_USD",
        "unit": "Current US$",
        "name": "GDP (current US$)",
        "world_allowed": True,
    },
    "NY.GDP.MKTP.KD.ZG": {
        "id": "GDP_GROWTH",
        "unit": "%",
        "name": "GDP growth (annual %)",
        "world_allowed": False,
    },
    "NY.GDP.MKTP.KD": {
        "id": "GDP_CONSTANT_2015_USD",
        "unit": "Constant 2015 US$",
        "name": "GDP (constant 2015 US$)",
        "world_allowed": False,
    },
    "NY.GDP.PCAP.PP.KD": {
        "id": "GDP_PER_CAPITA_PPP",
        "unit": "Constant 2021 international $",
        "name": "GDP per capita, PPP (constant 2021 international $)",
        "world_allowed": False,
    },
    "SP.POP.TOTL": {
        "id": "POPULATION",
        "unit": "Persons",
        "name": "Population, total",
        "world_allowed": False,
    },
}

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

    print("=" * 65)
    print("WORLD BANK INDICATORS - DATA VALIDATION")
    print("=" * 65)

    print(f"Input file: {INPUT_FILE}")

    if not INPUT_FILE.exists():
        print("\nERROR: Input CSV file not found.")
        return 1

    # --------------------------------------------------
    # READ CSV
    # --------------------------------------------------

    try:
        with open(
            INPUT_FILE,
            "r",
            encoding="utf-8-sig",
            newline=""
        ) as file:
            reader = csv.DictReader(file)

            columns = set(reader.fieldnames or [])

            missing_columns = REQUIRED_COLUMNS - columns

            if missing_columns:
                errors.append(
                    f"Missing required columns: "
                    f"{sorted(missing_columns)}"
                )
                print("\nERROR: Required columns are missing.")
                for error in errors:
                    print(f" - {error}")
                return 1

            rows = list(reader)

    except Exception as exc:
        print(f"\nERROR reading CSV: {exc}")
        return 1

    total_rows = len(rows)

    print(f"\nTotal rows: {total_rows}")
    print(f"Expected indicators: {len(INDICATORS)}")
    print(f"Expected countries: {len(COUNTRIES)}")
    print(f"Period: {START_YEAR}-{END_YEAR}")

    # --------------------------------------------------
    # EXPECTED OBSERVATIONS
    # --------------------------------------------------

    expected_keys = set()

    for indicator_code, config in INDICATORS.items():

        geographic_entities = set(COUNTRIES)

        if config["world_allowed"]:
            geographic_entities.add(WORLD_CODE)

        for country in geographic_entities:
            for year in range(START_YEAR, END_YEAR + 1):

                expected_keys.add(
                    (country, year, indicator_code)
                )

    # --------------------------------------------------
    # COUNTERS
    # --------------------------------------------------

    actual_keys = []
    country_names = defaultdict(set)
    indicator_rows = Counter()
    available_values = Counter()
    missing_values = Counter()

    downloaded_timestamps = set()

    # --------------------------------------------------
    # ROW VALIDATION
    # --------------------------------------------------

    for row_number, row in enumerate(rows, start=2):

        country = row["country_iso3"].strip()
        country_name = row["country_name"].strip()
        indicator_code = row["indicator_code"].strip()
        indicator_id = row["indicator_id"].strip()
        indicator_name = row["indicator_name"].strip()
        unit = row["unit"].strip()
        value_text = row["value"].strip()
        value_status = row["value_status"].strip()
        source = row["source"].strip()
        source_url = row["source_url"].strip()
        timestamp = row["downloaded_at_utc"].strip()

        # Country validation

        if country not in COUNTRIES and country != WORLD_CODE:
            errors.append(
                f"Row {row_number}: unexpected country {country}"
            )

        if not country_name:
            errors.append(
                f"Row {row_number}: country_name is empty"
            )

        if country and country_name:
            country_names[country].add(country_name)

        # Year validation

        try:
            year = int(row["year"])

            if not START_YEAR <= year <= END_YEAR:
                errors.append(
                    f"Row {row_number}: year outside expected period: {year}"
                )

        except (ValueError, TypeError):
            errors.append(
                f"Row {row_number}: invalid year '{row['year']}'"
            )
            continue

        # Indicator validation

        if indicator_code not in INDICATORS:
            errors.append(
                f"Row {row_number}: unexpected indicator {indicator_code}"
            )
            continue

        config = INDICATORS[indicator_code]

        if indicator_id != config["id"]:
            errors.append(
                f"Row {row_number}: incorrect indicator_id "
                f"for {indicator_code}"
            )

        if indicator_name != config["name"]:
            errors.append(
                f"Row {row_number}: incorrect indicator_name "
                f"for {indicator_code}"
            )

        if unit != config["unit"]:
            errors.append(
                f"Row {row_number}: incorrect unit "
                f"for {indicator_code}: {unit}"
            )

        # WLD validation

        if country == WORLD_CODE and not config["world_allowed"]:
            errors.append(
                f"Row {row_number}: WLD is not allowed "
                f"for {indicator_code}"
            )

        # Duplicate validation

        key = (country, year, indicator_code)
        actual_keys.append(key)

        indicator_rows[indicator_code] += 1

        # Numeric value validation

        if value_text:

            try:
                numeric_value = float(value_text)

                if not math.isfinite(numeric_value):
                    errors.append(
                        f"Row {row_number}: non-finite numeric value"
                    )
                else:
                    available_values[indicator_code] += 1

            except ValueError:
                errors.append(
                    f"Row {row_number}: invalid numeric value '{value_text}'"
                )

            if not value_status.startswith("Published value"):
                errors.append(
                    f"Row {row_number}: numeric value has unexpected "
                    f"value_status '{value_status}'"
                )

        else:

            missing_values[indicator_code] += 1

            if "Missing" not in value_status:
                errors.append(
                    f"Row {row_number}: empty value has unexpected "
                    f"value_status '{value_status}'"
                )

        # Source metadata

        if not source:
            errors.append(
                f"Row {row_number}: source is empty"
            )

        if not source_url:
            errors.append(
                f"Row {row_number}: source_url is empty"
            )

        if not timestamp:
            errors.append(
                f"Row {row_number}: downloaded_at_utc is empty"
            )
        else:
            try:
                parsed_timestamp = datetime.fromisoformat(
                    timestamp.replace("Z", "+00:00")
                )

                if parsed_timestamp.tzinfo is None:
                    errors.append(
                        f"Row {row_number}: timestamp has no timezone"
                    )

                downloaded_timestamps.add(timestamp)

            except ValueError:
                errors.append(
                    f"Row {row_number}: invalid timestamp '{timestamp}'"
                )

    # --------------------------------------------------
    # DUPLICATES
    # --------------------------------------------------

    key_counts = Counter(actual_keys)

    duplicates = [
        key for key, count in key_counts.items()
        if count > 1
    ]

    for key in duplicates:
        errors.append(
            f"Duplicate observation: {key}"
        )

    # --------------------------------------------------
    # MISSING / UNEXPECTED COMBINATIONS
    # --------------------------------------------------

    actual_key_set = set(actual_keys)

    missing_combinations = expected_keys - actual_key_set
    unexpected_combinations = actual_key_set - expected_keys

    for key in sorted(missing_combinations):
        errors.append(
            f"Missing expected observation: {key}"
        )

    for key in sorted(unexpected_combinations):
        errors.append(
            f"Unexpected observation: {key}"
        )

    # --------------------------------------------------
    # COUNTRY NAME CONSISTENCY
    # --------------------------------------------------

    for country, names in country_names.items():

        if len(names) > 1:
            errors.append(
                f"Inconsistent country names for {country}: "
                f"{sorted(names)}"
            )

    # --------------------------------------------------
    # WARNINGS
    # --------------------------------------------------

    total_missing_values = sum(missing_values.values())

    if total_missing_values > 0:
        warnings.append(
            f"{total_missing_values} economic observations "
            f"have missing values."
        )

    if len(downloaded_timestamps) > 1:
        warnings.append(
            "More than one download timestamp found in the CSV."
        )

    # --------------------------------------------------
    # RESULTS
    # --------------------------------------------------

    print("\n" + "=" * 65)
    print("INDICATOR SUMMARY")
    print("=" * 65)

    for code, config in INDICATORS.items():

        print(f"\n{config['name']}")
        print(f"  Code: {code}")
        print(f"  Rows: {indicator_rows[code]}")
        print(f"  Available values: {available_values[code]}")
        print(f"  Missing values: {missing_values[code]}")

    print("\n" + "=" * 65)
    print("STRUCTURAL VALIDATION")
    print("=" * 65)

    print(f"Expected observations: {len(expected_keys)}")
    print(f"Actual observations: {total_rows}")
    print(f"Missing combinations: {len(missing_combinations)}")
    print(f"Unexpected combinations: {len(unexpected_combinations)}")
    print(f"Duplicate combinations: {len(duplicates)}")
    print(f"Download timestamps: {len(downloaded_timestamps)}")

    print("\n" + "=" * 65)
    print("QUALITY CHECK RESULTS")
    print("=" * 65)

    print(f"Errors: {len(errors)}")
    print(f"Warnings: {len(warnings)}")

    if errors:
        print("\nERROR DETAILS:")

        for error in errors[:20]:
            print(f" - {error}")

        if len(errors) > 20:
            print(f" ... and {len(errors) - 20} more errors.")

    if warnings:
        print("\nWARNINGS:")

        for warning in warnings:
            print(f" - {warning}")

    if errors:
        print("\nQUALITY CHECK: FAILED")
        return 1

    print("\nQUALITY CHECK: PASSED")

    if warnings:
        print("Note: Structural validation passed, but review warnings.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
