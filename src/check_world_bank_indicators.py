
import requests

API_BASE = "https://api.worldbank.org/v2"

COUNTRIES = [
    "USA", "CHN", "RUS", "FRA", "DEU",
    "ITA", "IND", "EGY", "CAN", "BRA",
    "AUS", "JPN", "KOR", "VNM", "UKR"
]

INDICATORS = {
    "NY.GDP.MKTP.CD": "GDP, current US$",
    "NY.GDP.MKTP.KD.ZG": "GDP growth, annual %",
    "NY.GDP.MKTP.KD": "GDP, constant 2015 US$",
    "NY.GDP.PCAP.PP.KD": "GDP per capita, PPP",
    "SP.POP.TOTL": "Population, total",
}

START_YEAR = 1995
END_YEAR = 2025
EXPECTED_YEARS = END_YEAR - START_YEAR + 1
TIMEOUT = 60


def check_indicator(indicator_code, indicator_name):
    country_path = ";".join(COUNTRIES)

    url = (
        f"{API_BASE}/country/{country_path}/indicator/"
        f"{indicator_code}"
    )

    params = {
        "date": f"{START_YEAR}:{END_YEAR}",
        "format": "json",
        "per_page": 20000,
    }

    response = requests.get(url, params=params, timeout=TIMEOUT)
    response.raise_for_status()

    payload = response.json()

    if not isinstance(payload, list) or len(payload) < 2:
        raise ValueError(f"Unexpected API response: {payload}")

    metadata = payload[0] or {}

    if metadata.get("message"):
        raise ValueError(metadata["message"])

    records = payload[1] or []

    available_by_country = {}

    for record in records:
        country = record.get("countryiso3code")
        year = int(record["date"])
        value = record.get("value")

        if country not in COUNTRIES:
            continue

        if value is not None:
            available_by_country.setdefault(country, []).append(year)

    expected_total = len(COUNTRIES) * EXPECTED_YEARS
    available_total = sum(
        len(set(years))
        for years in available_by_country.values()
    )

    missing_total = expected_total - available_total
    coverage = available_total / expected_total * 100

    print(f"\n{indicator_name}")
    print(f"Code: {indicator_code}")
    print("-" * 65)
    print(f"Expected observations: {expected_total}")
    print(f"Available observations: {available_total}")
    print(f"Missing observations: {missing_total}")
    print(f"Coverage: {coverage:.1f}%")
    print("\nCountry coverage:")

    for country in COUNTRIES:
        years = sorted(set(available_by_country.get(country, [])))

        if years:
            print(
                f"{country}: {len(years)}/{EXPECTED_YEARS} "
                f"| {min(years)}-{max(years)}"
            )
        else:
            print(f"{country}: NO DATA")


def check_world_gdp():
    print("\nWORLD AGGREGATE: WLD")
    print("-" * 65)

    url = (
        f"{API_BASE}/country/WLD/indicator/"
        "NY.GDP.MKTP.CD"
    )

    params = {
        "date": f"{START_YEAR}:{END_YEAR}",
        "format": "json",
        "per_page": 100,
    }

    response = requests.get(url, params=params, timeout=TIMEOUT)
    response.raise_for_status()

    payload = response.json()

    if not isinstance(payload, list) or len(payload) < 2:
        raise ValueError(f"Unexpected API response: {payload}")

    records = payload[1] or []

    available_years = sorted(
        int(record["date"])
        for record in records
        if record.get("value") is not None
    )

    print(f"Available years: {len(available_years)}/{EXPECTED_YEARS}")

    if available_years:
        print(f"First year: {min(available_years)}")
        print(f"Last year: {max(available_years)}")


def main():
    print("=" * 65)
    print("GLOBAL ECONOMIC OBSERVATORY")
    print("WORLD BANK INDICATOR AVAILABILITY CHECK")
    print(f"Period: {START_YEAR}-{END_YEAR}")
    print(f"Countries: {len(COUNTRIES)}")
    print("=" * 65)

    for code, name in INDICATORS.items():
        try:
            check_indicator(code, name)
        except Exception as error:
            print(f"\nERROR checking {code}: {error}")

    try:
        check_world_gdp()
    except Exception as error:
        print(f"\nERROR checking WLD: {error}")

    print("\n" + "=" * 65)
    print("CHECK COMPLETED")
    print("=" * 65)


if __name__ == "__main__":
    main()
