
import type {
  CountryYearData,
  GdpShareData,
  RealGdpIndexData,
  GlobalEconomicData,
} from "../types/economic";

const DATA_PATH = "/data/processed/";

/**
 * Correctly parses CSV, including:
 * - commas inside quoted values;
 * - escaped quotes ("");
 * - Windows and Unix line endings.
 */
function parseCsv(csv: string): string[][] {
  const text = csv.replace(/^\uFEFF/, "");

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        row.push(field);
        field = "";
      } else if (char === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else if (char === "\r") {
        // Ignore carriage return; newline is handled separately.
      } else {
        field += char;
      }
    }
  }

  if (inQuotes) {
    throw new Error("CSV contains an unclosed quoted field");
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((currentRow) =>
    currentRow.some((value) => value.trim() !== "")
  );
}

async function loadCsv<T>(
  filename: string,
  parser: (row: Record<string, string>) => T
): Promise<T[]> {
  const response = await fetch(`${DATA_PATH}${filename}`);

  if (!response.ok) {
    throw new Error(
      `Failed to load ${filename}: HTTP ${response.status}`
    );
  }

  const csv = await response.text();
  const rows = parseCsv(csv);

  if (rows.length < 2) {
    throw new Error(`${filename} contains no data`);
  }

  const headers = rows[0].map((header) => header.trim());

  return rows.slice(1).map((values, index) => {
    if (values.length !== headers.length) {
      throw new Error(
        `Invalid CSV row ${index + 2} in ${filename}: ` +
        `expected ${headers.length} columns, received ${values.length}`
      );
    }

    const row = Object.fromEntries(
      headers.map((header, i) => [header, values[i]])
    );

    return parser(row);
  });
}

function toNumber(value: string, field: string): number {
  const result = Number(value);

  if (!Number.isFinite(result)) {
    throw new Error(
      `Invalid numeric value in ${field}: ${value}`
    );
  }

  return result;
}

export async function loadGlobalEconomicData(): Promise<GlobalEconomicData> {
  const [countryYear, gdpShare, realGdpIndex] = await Promise.all([
    loadCsv<CountryYearData>(
      "global_overview_country_year.csv",
      (row) => ({
        country_iso3: row.country_iso3,
        country_name: row.country_name,
        year: toNumber(row.year, "year"),
        gdp_current_usd: toNumber(
          row.gdp_current_usd,
          "gdp_current_usd"
        ),
        gdp_growth_pct: toNumber(
          row.gdp_growth_pct,
          "gdp_growth_pct"
        ),
        gdp_constant_2015_usd: toNumber(
          row.gdp_constant_2015_usd,
          "gdp_constant_2015_usd"
        ),
        gdp_per_capita_ppp_2021_intl_usd: toNumber(
          row.gdp_per_capita_ppp_2021_intl_usd,
          "gdp_per_capita_ppp_2021_intl_usd"
        ),
        population: toNumber(row.population, "population"),
        data_source: row.data_source,
        downloaded_at_utc: row.downloaded_at_utc,
      })
    ),

    loadCsv<GdpShareData>(
      "global_gdp_share.csv",
      (row) => ({
        country_iso3: row.country_iso3,
        country_name: row.country_name,
        year: toNumber(row.year, "year"),
        country_gdp_current_usd: toNumber(
          row.country_gdp_current_usd,
          "country_gdp_current_usd"
        ),
        world_gdp_current_usd: toNumber(
          row.world_gdp_current_usd,
          "world_gdp_current_usd"
        ),
        gdp_share_world_pct: toNumber(
          row.gdp_share_world_pct,
          "gdp_share_world_pct"
        ),
        data_source: row.data_source,
        downloaded_at_utc: row.downloaded_at_utc,
      })
    ),

    loadCsv<RealGdpIndexData>(
      "global_real_gdp_index.csv",
      (row) => ({
        country_iso3: row.country_iso3,
        country_name: row.country_name,
        year: toNumber(row.year, "year"),
        base_year: toNumber(row.base_year, "base_year"),
        base_gdp_constant_2015_usd: toNumber(
          row.base_gdp_constant_2015_usd,
          "base_gdp_constant_2015_usd"
        ),
        gdp_constant_2015_usd: toNumber(
          row.gdp_constant_2015_usd,
          "gdp_constant_2015_usd"
        ),
        real_gdp_index_1995_100: toNumber(
          row.real_gdp_index_1995_100,
          "real_gdp_index_1995_100"
        ),
        data_source: row.data_source,
        downloaded_at_utc: row.downloaded_at_utc,
      })
    ),
  ]);

  return {
    countryYear,
    gdpShare,
    realGdpIndex,
  };
}
