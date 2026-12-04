
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt


# ==================================================
# 1. PROJECT SETTINGS
# ==================================================

PROJECT_ROOT = Path(__file__).resolve().parents[1]

INPUT_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "world_bank_gdp_growth_1995_2025.csv"
)

PROCESSED_DIR = PROJECT_ROOT / "data" / "processed"
FIGURES_DIR = PROJECT_ROOT / "reports" / "figures"

START_YEAR = 1995
END_YEAR = 2025

PERIODS = {
    "1995-2004": (1995, 2004),
    "2005-2014": (2005, 2014),
    "2015-2025": (2015, 2025),
}


# ==================================================
# 2. LOAD AND CHECK DATA
# ==================================================

def load_data():

    print("Loading World Bank GDP growth data...")

    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Input file not found: {INPUT_FILE}"
        )

    df = pd.read_csv(INPUT_FILE)

    required_columns = {
        "country_iso3",
        "country_name",
        "year",
        "value",
        "indicator_id",
    }

    missing_columns = required_columns - set(df.columns)

    if missing_columns:
        raise ValueError(
            f"Missing columns: {sorted(missing_columns)}"
        )

    df["year"] = pd.to_numeric(
        df["year"], errors="coerce"
    )

    df["value"] = pd.to_numeric(
        df["value"], errors="coerce"
    )

    if df[["year", "value"]].isna().any().any():
        raise ValueError(
            "Missing or invalid year/value detected."
        )

    df["year"] = df["year"].astype(int)

    df = df[
        (df["year"] >= START_YEAR)
        & (df["year"] <= END_YEAR)
    ].copy()

    if df["country_iso3"].nunique() != 15:
        raise ValueError(
            "Expected exactly 15 countries."
        )

    if df.duplicated(
        subset=["country_iso3", "year"]
    ).any():
        raise ValueError(
            "Duplicate country/year combinations found."
        )

    if not (df["indicator_id"] == "GDP_GROWTH").all():
        raise ValueError(
            "Unexpected indicator found."
        )

    df = df.sort_values(
        ["country_name", "year"]
    ).reset_index(drop=True)

    print(f"Loaded observations: {len(df)}")
    print(f"Countries: {df['country_iso3'].nunique()}")
    print(
        f"Period: {df['year'].min()}-{df['year'].max()}"
    )

    return df


# ==================================================
# 3. PREPARE OUTPUT FOLDERS
# ==================================================

def prepare_folders():

    PROCESSED_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    FIGURES_DIR.mkdir(
        parents=True,
        exist_ok=True
    )


# ==================================================
# 4. CHART 1 - ANNUAL GDP GROWTH
# ==================================================

def create_annual_growth_chart(df):

    print("\nCreating chart 1...")

    countries = (
        df[["country_iso3", "country_name"]]
        .drop_duplicates()
        .sort_values("country_name")
    )

    fig, axes = plt.subplots(
        nrows=3,
        ncols=5,
        figsize=(19, 12),
        sharex=True,
        sharey=True
    )

    for ax, country in zip(
        axes.flatten(),
        countries.itertuples(index=False)
    ):

        iso = country.country_iso3
        name = country.country_name

        country_data = df[
            df["country_iso3"] == iso
        ].sort_values("year")

        ax.plot(
            country_data["year"],
            country_data["value"],
            linewidth=1.5
        )

        ax.axhline(
            0,
            linestyle="--",
            linewidth=0.8
        )

        ax.set_title(
            f"{name} ({iso})",
            fontsize=9
        )

        ax.grid(
            True,
            alpha=0.25
        )

        ax.set_xticks(
            range(1995, 2026, 5)
        )

    fig.suptitle(
        "Annual Real GDP Growth — 15 Economies",
        fontsize=16
    )

    fig.supxlabel("Year")
    fig.supylabel("GDP growth (%)")

    fig.tight_layout()

    output = (
        FIGURES_DIR
        / "01_annual_gdp_growth.png"
    )

    fig.savefig(
        output,
        dpi=160,
        bbox_inches="tight"
    )

    plt.close(fig)

    print(f"Saved: {output}")


# ==================================================
# 5. CHART 2 - FIVE YEAR ROLLING AVERAGE
# ==================================================

def create_rolling_average_chart(df):

    print("\nCreating chart 2...")

    countries = (
        df[["country_iso3", "country_name"]]
        .drop_duplicates()
        .sort_values("country_name")
    )

    fig, axes = plt.subplots(
        nrows=3,
        ncols=5,
        figsize=(19, 12),
        sharex=True,
        sharey=True
    )

    for ax, country in zip(
        axes.flatten(),
        countries.itertuples(index=False)
    ):

        iso = country.country_iso3
        name = country.country_name

        country_data = (
            df[df["country_iso3"] == iso]
            .sort_values("year")
            .copy()
        )

        country_data["growth_5y_average"] = (
            country_data["value"]
            .rolling(window=5, min_periods=5)
            .mean()
        )

        ax.plot(
            country_data["year"],
            country_data["growth_5y_average"],
            linewidth=1.7
        )

        ax.axhline(
            0,
            linestyle="--",
            linewidth=0.8
        )

        ax.set_title(
            f"{name} ({iso})",
            fontsize=9
        )

        ax.grid(
            True,
            alpha=0.25
        )

        ax.set_xticks(
            range(1995, 2026, 5)
        )

    fig.suptitle(
        "GDP Growth — 5-Year Rolling Average",
        fontsize=16
    )

    fig.supxlabel("Year")
    fig.supylabel("Average GDP growth (%)")

    fig.tight_layout()

    output = (
        FIGURES_DIR
        / "02_gdp_growth_5y_average.png"
    )

    fig.savefig(
        output,
        dpi=160,
        bbox_inches="tight"
    )

    plt.close(fig)

    print(f"Saved: {output}")


# ==================================================
# 6. CALCULATE AVERAGE GROWTH BY PERIOD
# ==================================================

def calculate_period_averages(df):

    print("\nCalculating period averages...")

    results = []

    for period_name, (start, end) in PERIODS.items():

        period_data = df[
            (df["year"] >= start)
            & (df["year"] <= end)
        ]

        grouped = (
            period_data
            .groupby(
                ["country_iso3", "country_name"]
            )
            .agg(
                average_growth_pct=("value", "mean"),
                observations_count=("year", "nunique")
            )
            .reset_index()
        )

        grouped["period"] = period_name

        results.append(grouped)

    summary = pd.concat(
        results,
        ignore_index=True
    )

    output = (
        PROCESSED_DIR
        / "gdp_growth_average_by_period.csv"
    )

    summary.to_csv(
        output,
        index=False,
        float_format="%.4f"
    )

    print(f"Saved summary: {output}")

    return summary


# ==================================================
# 7. CHART 3 - COUNTRY COMPARISON
# ==================================================

def create_period_comparison_chart(summary):

    print("\nCreating chart 3...")

    pivot = summary.pivot(
        index="country_name",
        columns="period",
        values="average_growth_pct"
    )

    country_names = sorted(
        summary["country_name"].unique()
    )

    period_names = list(PERIODS.keys())

    pivot = pivot.reindex(
        index=country_names,
        columns=period_names
    )

    fig, ax = plt.subplots(
        figsize=(14, 10)
    )

    positions = np.arange(
        len(country_names)
    )

    bar_height = 0.24

    for i, period in enumerate(period_names):

        offset = (
            i - (len(period_names) - 1) / 2
        ) * bar_height

        ax.barh(
            positions + offset,
            pivot[period].values,
            height=bar_height,
            label=period
        )

    ax.set_yticks(positions)
    ax.set_yticklabels(country_names)

    ax.invert_yaxis()

    ax.axvline(
        0,
        linestyle="--",
        linewidth=0.8
    )

    ax.set_xlabel(
        "Average annual GDP growth (%)"
    )

    ax.set_title(
        "Average GDP Growth — Country Comparison",
        fontsize=15
    )

    ax.legend(
        title="Period"
    )

    ax.grid(
        axis="x",
        alpha=0.25
    )

    fig.tight_layout()

    output = (
        FIGURES_DIR
        / "03_country_period_comparison.png"
    )

    fig.savefig(
        output,
        dpi=160,
        bbox_inches="tight"
    )

    plt.close(fig)

    print(f"Saved: {output}")


# ==================================================
# 8. MAIN
# ==================================================

def main():

    print("=" * 60)
    print("GLOBAL ECONOMIC OBSERVATORY")
    print("GDP GROWTH ANALYSIS")
    print("=" * 60)

    prepare_folders()

    df = load_data()

    create_annual_growth_chart(df)

    create_rolling_average_chart(df)

    summary = calculate_period_averages(df)

    create_period_comparison_chart(summary)

    print("\n" + "=" * 60)
    print("ANALYSIS COMPLETED SUCCESSFULLY")
    print("=" * 60)


if __name__ == "__main__":
    main()
