
export interface CountryYearData {
  country_iso3: string;
  country_name: string;
  year: number;
  gdp_current_usd: number;
  gdp_growth_pct: number;
  gdp_constant_2015_usd: number;
  gdp_per_capita_ppp_2021_intl_usd: number;
  population: number;
  data_source: string;
  downloaded_at_utc: string;
}

export interface GdpShareData {
  country_iso3: string;
  country_name: string;
  year: number;
  country_gdp_current_usd: number;
  world_gdp_current_usd: number;
  gdp_share_world_pct: number;
  data_source: string;
  downloaded_at_utc: string;
}

export interface RealGdpIndexData {
  country_iso3: string;
  country_name: string;
  year: number;
  base_year: number;
  base_gdp_constant_2015_usd: number;
  gdp_constant_2015_usd: number;
  real_gdp_index_1995_100: number;
  data_source: string;
  downloaded_at_utc: string;
}

export interface GlobalEconomicData {
  countryYear: CountryYearData[];
  gdpShare: GdpShareData[];
  realGdpIndex: RealGdpIndexData[];
}
