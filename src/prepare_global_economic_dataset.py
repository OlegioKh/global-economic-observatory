
import csv
from collections import defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path


# ==================================================
# CONFIGURATION
# ==================================================

ROOT_DIR = Path(__file__).resolve().parent.parent

INPUT_FILE = (
    ROOT_DIR
    / "data"
    / "raw"
    / "world_bank_indicators_1995_2025.csv"
)

OUTPUT_DIR = ROOT_DIR / "data" / "processed"

START_YEAR = 1995
END_YEAR = 2025
BASE_YEAR = 1995

COUNTRIES = {
    "USA", "CHN", "RUS", "FRA", "DEU",
    "ITA", "IND", "EGY", "CAN", "BRA",
    "AUS", "JPN", "KOR", "VNM", "UKR"
}

WORLD_CODE = "WLD"


# World Bank indicator codes

GDP_CURRENT = "NY.GDP.MKTP.CD"
GDP_GROWTH = "NY.GDP.MKTP.KD.ZG"
GDP_CONSTANT = "NY.GDP.MKTP.KD"
GDP_PER_CAPITA_PPP = "NY.GDP.PCAP.PP.KD"
POPULATION = "SP.POP.TOTL"


INDICATOR_COLUMNS = {
    GDP_CURRENT: "gdp_current_usd",
    GDP_GROWTH: "gdp_growth_pct",
    GDP_CONSTANT: "gdp_constant_2015_usd",
    GDP_PER_CAPITA_PPP: "gdp_per_capita_ppp_2021_intl_usd",
    POPULATION: "population",
}


# ==================================================
# HELPER FUNCTIONS
# ==================================================

def parse_decimal(value):

    if value is None or value.strip() == "":
        return None

    try:
        number = Decimal(value.strip())

        if not number.is_finite():
            raise ValueError(f"Non-finite value: {value}")

        return number

    except InvalidOperation:
        raise ValueError(f"Invalid numeric value: {value}")


def format_decimal(value):

    if value is None:
        return ""

    return format(value, "f")


def write_csv(file_path, fieldnames, rows):

    with open(
        file_path,
        "w",
        encoding="utf-8-sig",
        newline=""
    ) as file:

        writer = csv.DictWriter(
            file,
            fieldnames=fieldnames
        )

        writer.writeheader()
        writer.writerows(rows)


# ==================================================
# LOAD RAW DATA
# ==================================================

def load_raw_data():

    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Input file not found: {INPUT_FILE}"
        )

    observations = {}
    country_names = {}
    downloaded_timestamps = set()

    print("=" * 65)
    print("GLOBAL ECONOMIC OBSERVATORY")
    print("DATA PREPARATION")
    print("=" * 65)

    print(f"\nReading: {INPUT_FILE}")

    with open(
        INPUT_FILE,
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as file:

        reader = csv.DictReader(file)

        for row in reader:

            country = row["country_iso3"].strip()
            year = int(row["year"])
            indicator = row["indicator_code"].strip()

            if indicator not in INDICATOR_COLUMNS:
                raise ValueError(
                    f"Unexpected indicator: {indicator}"
                )

            key = (country, year, indicator)

            if key in observations:
                raise ValueError(
                    f"Duplicate observation: {key}"
                )

            value = parse_decimal(row["value"])

            observations[key] = {
                "value": value,
                "raw_value": row["value"].strip(),
            }

            country_names[country] = row["country_name"].strip()

            downloaded_timestamps.add(
                row["downloaded_at_utc"].strip()
            )

    if len(downloaded_timestamps) != 1:
        raise ValueError(
            "Expected exactly one download timestamp. "
            f"Found: {len(downloaded_timestamps)}"
        )

    downloaded_at = next(iter(downloaded_timestamps))

    print(f"Loaded observations: {len(observations)}")
    print(f"Countries: {len(COUNTRIES)}")
    print(f"Download timestamp: {downloaded_at}")

    return observations, country_names, downloaded_at


# ==================================================
# DATA ACCESS
# ==================================================

def get_observation(observations, country, year, indicator):

    key = (country, year, indicator)

    record = observations.get(key)

    if record is None:
        return None

    return record["value"]


def get_raw_value(observations, country, year, indicator):

    key = (country, year, indicator)

    record = observations.get(key)

    if record is None:
        return ""

    return record["raw_value"]


# ==================================================
# DATASET 1: COUNTRY / YEAR
# ==================================================

def create_country_year_dataset(
    observations,
    country_names,
    downloaded_at
):

    print("\nPreparing country-year dataset...")

    rows = []

    for country in sorted(COUNTRIES):

        for year in range(START_YEAR, END_YEAR + 1):

            row = {
                "country_iso3": country,
                "country_name": country_names[country],
                "year": year,

                "gdp_current_usd": get_raw_value(
                    observations, country, year, GDP_CURRENT
                ),

                "gdp_growth_pct": get_raw_value(
                    observations, country, year, GDP_GROWTH
                ),

                "gdp_constant_2015_usd": get_raw_value(
                    observations, country, year, GDP_CONSTANT
                ),

                "gdp_per_capita_ppp_2021_intl_usd": get_raw_value(
                    observations, country, year, GDP_PER_CAPITA_PPP
                ),

                "population": get_raw_value(
                    observations, country, year, POPULATION
                ),

                "data_source": "World Bank - World Development Indicators",
                "downloaded_at_utc": downloaded_at,
            }

            rows.append(row)

    output_file = OUTPUT_DIR / "global_overview_country_year.csv"

    fieldnames = [
        "country_iso3",
        "country_name",
        "year",
        "gdp_current_usd",
        "gdp_growth_pct",
        "gdp_constant_2015_usd",
        "gdp_per_capita_ppp_2021_intl_usd",
        "population",
        "data_source",
        "downloaded_at_utc",
    ]

    write_csv(output_file, fieldnames, rows)

    print(f"Created: {output_file.name}")
    print(f"Rows: {len(rows)}")

    return rows


# ==================================================
# DATASET 2: GDP SHARE OF WORLD GDP
# ==================================================

def create_gdp_share_dataset(
    observations,
    country_names,
    downloaded_at
):

    print("\nCalculating country shares of world GDP...")

    rows = []

    for year in range(START_YEAR, END_YEAR + 1):

        world_gdp = get_observation(
            observations,
            WORLD_CODE,
            year,
            GDP_CURRENT
        )

        for country in sorted(COUNTRIES):

            country_gdp = get_observation(
                observations,
                country,
                year,
                GDP_CURRENT
            )

            if (
                country_gdp is not None
                and world_gdp is not None
                and world_gdp > 0
            ):

                share = (
                    country_gdp / world_gdp
                ) * Decimal("100")

            else:
                share = None

            rows.append({

                "country_iso3": country,
                "country_name": country_names[country],
                "year": year,

                "country_gdp_current_usd": format_decimal(
                    country_gdp
                ),

                "world_gdp_current_usd": format_decimal(
                    world_gdp
                ),

                "gdp_share_world_pct": format_decimal(
                    share
                ),

                "data_source": "World Bank - World Development Indicators",
                "downloaded_at_utc": downloaded_at,
            })

    output_file = OUTPUT_DIR / "global_gdp_share.csv"

    fieldnames = [
        "country_iso3",
        "country_name",
        "year",
        "country_gdp_current_usd",
        "world_gdp_current_usd",
        "gdp_share_world_pct",
        "data_source",
        "downloaded_at_utc",
    ]

    write_csv(output_file, fieldnames, rows)

    print(f"Created: {output_file.name}")
    print(f"Rows: {len(rows)}")

    return rows


# ==================================================
# DATASET 3: REAL GDP INDEX (1995 = 100)
# ==================================================

def create_real_gdp_index_dataset(
    observations,
    country_names,
    downloaded_at
):

    print("\nCalculating real GDP index...")

    rows = []

    for country in sorted(COUNTRIES):

        base_gdp = get_observation(
            observations,
            country,
            BASE_YEAR,
            GDP_CONSTANT
        )

        for year in range(START_YEAR, END_YEAR + 1):

            current_gdp = get_observation(
                observations,
                country,
                year,
                GDP_CONSTANT
            )

            if (
                base_gdp is not None
                and base_gdp != 0
                and current_gdp is not None
            ):

                index_value = (
                    current_gdp / base_gdp
                ) * Decimal("100")

            else:
                index_value = None

            rows.append({

                "country_iso3": country,
                "country_name": country_names[country],
                "year": year,

                "base_year": BASE_YEAR,

                "base_gdp_constant_2015_usd": format_decimal(
                    base_gdp
                ),

                "gdp_constant_2015_usd": format_decimal(
                    current_gdp
                ),

                "real_gdp_index_1995_100": format_decimal(
                    index_value
                ),

                "data_source": "World Bank - World Development Indicators",
                "downloaded_at_utc": downloaded_at,
            })

    output_file = OUTPUT_DIR / "global_real_gdp_index.csv"

    fieldnames = [
        "country_iso3",
        "country_name",
        "year",
        "base_year",
        "base_gdp_constant_2015_usd",
        "gdp_constant_2015_usd",
        "real_gdp_index_1995_100",
        "data_source",
        "downloaded_at_utc",
    ]

    write_csv(output_file, fieldnames, rows)

    print(f"Created: {output_file.name}")
    print(f"Rows: {len(rows)}")

    return rows


# ==================================================
# QUALITY CHECKS
# ==================================================

def validate_processed_data(
    country_year_rows,
    gdp_share_rows,
    real_gdp_rows
):

    print("\n" + "=" * 65)
    print("PROCESSED DATA VALIDATION")
    print("=" * 65)

    expected_rows = len(COUNTRIES) * (
        END_YEAR - START_YEAR + 1
    )

    datasets = {
        "Country-year": country_year_rows,
        "GDP share": gdp_share_rows,
        "Real GDP index": real_gdp_rows,
    }

    errors = []

    for name, rows in datasets.items():

        print(f"{name}: {len(rows)} rows")

        if len(rows) != expected_rows:
            errors.append(
                f"{name}: expected {expected_rows}, "
                f"got {len(rows)}"
            )

        keys = [
            (row["country_iso3"], row["year"])
            for row in rows
        ]

        if len(keys) != len(set(keys)):
            errors.append(
                f"{name}: duplicate country-year combinations"
            )

    # Verify GDP share calculations

    for row in gdp_share_rows:

        country_gdp = parse_decimal(
            row["country_gdp_current_usd"]
        )

        world_gdp = parse_decimal(
            row["world_gdp_current_usd"]
        )

        share = parse_decimal(
            row["gdp_share_world_pct"]
        )

        if country_gdp is None or world_gdp is None:
            if share is not None:
                errors.append(
                    "GDP share exists despite missing GDP data."
                )
        else:
            if world_gdp <= 0:
                errors.append(
                    "World GDP must be positive for share calculation."
                )
            else:
                expected_share = (
                    country_gdp / world_gdp
                ) * Decimal("100")

                if share is None or abs(
                    share - expected_share
                ) > Decimal("0.000000000001"):
                    errors.append(
                        "Incorrect GDP share calculation."
                    )

    # Verify base year index

    for row in real_gdp_rows:

        if row["year"] == BASE_YEAR:

            index_value = parse_decimal(
                row["real_gdp_index_1995_100"]
            )

            if index_value is not None and abs(
                index_value - Decimal("100")
            ) > Decimal("0.000000000001"):

                errors.append(
                    f"Incorrect base-year index for "
                    f"{row['country_iso3']}."
                )

    if errors:

        print(f"\nErrors: {len(errors)}")

        for error in errors[:20]:
            print(f" - {error}")

        raise RuntimeError(
            "Processed data validation failed."
        )

    print("\nErrors: 0")
    print("QUALITY CHECK: PASSED")


# ==================================================
# MAIN
# ==================================================

def main():

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    observations, country_names, downloaded_at = (
        load_raw_data()
    )

    country_year_rows = create_country_year_dataset(
        observations,
        country_names,
        downloaded_at
    )

    gdp_share_rows = create_gdp_share_dataset(
        observations,
        country_names,
        downloaded_at
    )

    real_gdp_rows = create_real_gdp_index_dataset(
        observations,
        country_names,
        downloaded_at
    )

    validate_processed_data(
        country_year_rows,
        gdp_share_rows,
        real_gdp_rows
    )

    print("\n" + "=" * 65)
    print("DATA PREPARATION COMPLETED")
    print("=" * 65)

    print(f"\nOutput directory: {OUTPUT_DIR}")

    print("\nGenerated files:")

    print("1. global_overview_country_year.csv")
    print("2. global_gdp_share.csv")
    print("3. global_real_gdp_index.csv")

    print("\nTotal processed rows:",
          len(country_year_rows)
          + len(gdp_share_rows)
          + len(real_gdp_rows))


if __name__ == "__main__":
    main()
