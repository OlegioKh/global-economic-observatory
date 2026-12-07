
import { useEffect, useMemo, useState, type ReactNode } from "react";
import GlobalGdpRanking from "./components/GlobalGdpRanking";
import ShareOfWorldGDP from "./components/ShareOfWorldGDP";
import RealGdpIndex from "./components/RealGdpIndex";
import ReactECharts from "echarts-for-react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Globe2,
  LayoutDashboard,
  LineChart,
  Moon,
  Search,
  Settings,
  Sun,
  Wallet,
} from "lucide-react";

import { loadGlobalEconomicData } from "./data/dataService";
import type {
  CountryYearData,
  GlobalEconomicData,
} from "./types/economic";

const countries = [
  { name: "United States", code: "USA", flag: "🇺🇸" },
  { name: "China", code: "CHN", flag: "🇨🇳" },
  { name: "Germany", code: "DEU", flag: "🇩🇪" },
  { name: "France", code: "FRA", flag: "🇫🇷" },
  { name: "Italy", code: "ITA", flag: "🇮🇹" },
  { name: "India", code: "IND", flag: "🇮🇳" },
  { name: "Russia", code: "RUS", flag: "🇷🇺" },
  { name: "Canada", code: "CAN", flag: "🇨🇦" },
  { name: "Brazil", code: "BRA", flag: "🇧🇷" },
  { name: "Australia", code: "AUS", flag: "🇦🇺" },
  { name: "Japan", code: "JPN", flag: "🇯🇵" },
  { name: "South Korea", code: "KOR", flag: "🇰🇷" },
  { name: "Vietnam", code: "VNM", flag: "🇻🇳" },
  { name: "Egypt", code: "EGY", flag: "🇪🇬" },
  { name: "Ukraine", code: "UKR", flag: "🇺🇦" },
];

type Language = "en" | "uk";
type Theme = "light" | "dark";
type RankingPeriod = "1Y" | "5Y" | "10Y" | "30Y";
type ChartPeriod = RankingPeriod;

const countryNames: Record<string, { en: string; uk: string }> = {
  USA: { en: "United States", uk: "США" },
  CHN: { en: "China", uk: "Китай" },
  DEU: { en: "Germany", uk: "Німеччина" },
  FRA: { en: "France", uk: "Франція" },
  ITA: { en: "Italy", uk: "Італія" },
  IND: { en: "India", uk: "Індія" },
  RUS: { en: "Russia", uk: "Росія" },
  CAN: { en: "Canada", uk: "Канада" },
  BRA: { en: "Brazil", uk: "Бразилія" },
  AUS: { en: "Australia", uk: "Австралія" },
  JPN: { en: "Japan", uk: "Японія" },
  KOR: { en: "South Korea", uk: "Південна Корея" },
  VNM: { en: "Vietnam", uk: "В'єтнам" },
  EGY: { en: "Egypt", uk: "Єгипет" },
  UKR: { en: "Ukraine", uk: "Україна" },
};

const translations = {
  en: {
    workspace: "WORKSPACE",
    overview: "Overview",
    countryProfiles: "Country Profiles",
    countryComparison: "Country Comparison",
    indicators: "Indicators",
    research: "Research & Insights",
    dataSources: "DATA & SOURCES",
    settings: "Settings",
    loading: "LOADING",
    dataLoaded: "DATA LOADED",
    loadError: "LOAD ERROR",
    loadingDescription: "Loading macroeconomic data...",
    observationsLoaded: "observations loaded",
    unknownError: "Unknown error",
    workspaceBreadcrumb: "Workspace",
    systemActive: "SYSTEM ACTIVE",
    globalMonitor: "GLOBAL ECONOMIC MONITOR",
    globalOverview: "Global Overview",
    overviewDescription:
      "Explore, compare and understand the world's leading economies.",
    dataCoverage: "DATA COVERAGE",
    countries: "COUNTRIES",
    acrossContinents: "Across 5 continents",
    indicatorsCount: "KEY ECONOMIC INDICATORS",
    indicatorDescriptions: [
      { name: "Nominal GDP", description: "The total value of goods and services produced, in US dollars." },
      { name: "Real GDP growth", description: "How much economic output changes after adjusting for inflation." },
      { name: "Real GDP", description: "The size of the economy measured at comparable prices." },
      { name: "Population", description: "The number of people living in the country." },
    ],
    dataPeriod: "DATA PERIOD",
    years: "years of data",
    chartQuestion: "HOW HAS REAL GDP CHANGED OVER TIME?",
    annualRealGdpGrowth: "Annual Real GDP Growth",
    averageGrowthLabel: (period: ChartPeriod, year: number) => period === "1Y" ? `Annual growth · ${year}` : `Average annual growth · ${period}` ,
    fiveYears: "5 Years",
    tenYears: "10 Years",
    thirtyYears: "30 Years",
    annualPercent: "Annual change, %",
    realGdpGrowth: "Real GDP Growth",
    loadingChart: "Loading chart data...",
    source: "Source: World Bank - World Development Indicators",
    observations: "OBSERVATIONS",
    countryQuestion: "WHICH ECONOMIES ARE GROWING FASTEST?",
    growthRanking: "Real GDP Growth Ranking",
    searchCountries: "Search countries...",
    noCountries: "No countries found",
    resetSearch: "Reset search",
    performanceQuestion: "HOW DO THE 15 ECONOMIES COMPARE?",
    performanceTitle: "Economic Performance by Country",
    performanceDescription:
      "Real GDP growth over different periods and population",
    rank: "RANK",
    country: "COUNTRY",
    gdpPerCapita: "GDP PER PERSON (INTL $ 2021)",
    population: "POPULATION",
    year: "YEAR",
    fiveYearCagr: "5Y average",
    tenYearCagr: "10Y average",
    thirtyYearCagr: "30Y average",
    rankingBy: "RANKING PERIOD",
    latestAnnualGrowth: (year: number) => `Real GDP growth in ${year} compared with ${year - 1}`,
    cagrExplanation: "Average annual change in the size of the economy over the selected period, adjusted for inflation.",
    tableNote: "Growth rates show the average annual change in the economy after adjusting for inflation. Population is the number of residents.",
    noData: "N/A",
    footer: "BUILT FOR ECONOMIC RESEARCH & ANALYSIS",
    languageEnglish: "English",
    languageUkrainian: "Ukrainian",
    lightTheme: "Light theme",
    darkTheme: "Dark theme",
    themeAutomatic: "Automatic theme based on local time",
    themeManual: "Manual theme selection",
    dataError: "Data error",
    latestYearLabel: (year: number) => `${year}` ,
    chartPeriodFooter: (period: ChartPeriod, count: number) =>
      `${period} · ${count} ANNUAL OBSERVATIONS`,
    thirtyYearFooter: (start: number, end: number, count: number) =>
      `${start}–${end} · ${count} OBSERVATIONS`,
    rankedBy: (period: string) => `AVERAGE REAL GDP GROWTH · ${period}`,
    languageLabel: "LANGUAGE",
    themeLabel: "THEME",
  },
  uk: {
    workspace: "РОБОЧИЙ ПРОСТІР",
    overview: "Огляд",
    countryProfiles: "Профілі країн",
    countryComparison: "Порівняння країн",
    indicators: "Індикатори",
    research: "Дослідження та аналітика",
    dataSources: "ДАНІ ТА ДЖЕРЕЛА",
    settings: "Налаштування",
    loading: "ЗАВАНТАЖЕННЯ",
    dataLoaded: "ДАНІ ЗАВАНТАЖЕНО",
    loadError: "ПОМИЛКА ЗАВАНТАЖЕННЯ",
    loadingDescription: "Завантаження макроекономічних даних...",
    observationsLoaded: "спостережень завантажено",
    unknownError: "Невідома помилка",
    workspaceBreadcrumb: "Робочий простір",
    systemActive: "СИСТЕМА АКТИВНА",
    globalMonitor: "ГЛОБАЛЬНИЙ ЕКОНОМІЧНИЙ МОНІТОРИНГ",
    globalOverview: "Глобальний огляд",
    overviewDescription:
      "Досліджуйте, порівнюйте та аналізуйте провідні економіки світу.",
    dataCoverage: "ОХОПЛЕННЯ ДАНИХ",
    countries: "КРАЇН",
    acrossContinents: "На 5 континентах",
    indicatorsCount: "ОСНОВНІ ЕКОНОМІЧНІ ПОКАЗНИКИ",
    indicatorDescriptions: [
      { name: "Номінальний ВВП", description: "Загальна вартість вироблених товарів і послуг у доларах США." },
      { name: "Реальне зростання ВВП", description: "Зміна обсягу економіки з урахуванням інфляції." },
      { name: "Реальний ВВП", description: "Розмір економіки в цінах, які можна порівнювати між роками." },
      { name: "Населення", description: "Кількість жителів країни." },
    ],
    dataPeriod: "ПЕРІОД ДАНИХ",
    years: "років даних",
    chartQuestion: "ЯК ЗМІНЮВАВСЯ РЕАЛЬНИЙ ВВП ЗА РОКАМИ?",
    annualRealGdpGrowth: "Річна динаміка реального ВВП",
    averageGrowthLabel: (period: ChartPeriod, year: number) => period === "1Y" ? `Річне зростання · ${year}` : `Середньорічне зростання · ${period === "5Y" ? "5 років" : period === "10Y" ? "10 років" : "30 років"}` ,
    fiveYears: "5 років",
    tenYears: "10 років",
    thirtyYears: "30 років",
    annualPercent: "Річна зміна, %",
    realGdpGrowth: "Зростання реального ВВП",
    loadingChart: "Завантаження даних графіка...",
    source: "Джерело: Світовий банк — World Development Indicators",
    observations: "СПОСТЕРЕЖЕНЬ",
    countryQuestion: "ЯКІ ЕКОНОМІКИ ЗРОСТАЮТЬ НАЙШВИДШЕ?",
    growthRanking: "Рейтинг зростання реального ВВП",
    searchCountries: "Пошук країн...",
    noCountries: "Країн не знайдено",
    resetSearch: "Скинути пошук",
    performanceQuestion: "ЯК СПІВВІДНОСЯТЬСЯ ПОКАЗНИКИ 15 ЕКОНОМІК?",
    performanceTitle: "Економічні показники за країнами",
    performanceDescription:
      "Зростання реального ВВП за різні періоди та чисельність населення",
    rank: "МІСЦЕ",
    country: "КРАЇНА",
    gdpPerCapita: "ВВП НА ОСОБУ (МІЖН. $ 2021)",
    population: "НАСЕЛЕННЯ",
    year: "РІК",
    fiveYearCagr: "5 років",
    tenYearCagr: "10 років",
    thirtyYearCagr: "30 років",
    rankingBy: "ПЕРІОД РЕЙТИНГУ",
    latestAnnualGrowth: (year: number) => `Зміна реального ВВП у ${year} році порівняно з ${year - 1} роком`,
    cagrExplanation: "Середньорічна зміна обсягу економіки за вибраний період з урахуванням інфляції.",
    tableNote: "Темпи зростання показують середню річну зміну економіки з урахуванням інфляції. Населення — кількість жителів країни.",
    noData: "Н/Д",
    footer: "СТВОРЕНО ДЛЯ ЕКОНОМІЧНИХ ДОСЛІДЖЕНЬ ТА АНАЛІЗУ",
    languageEnglish: "Англійська",
    languageUkrainian: "Українська",
    lightTheme: "Світла тема",
    darkTheme: "Темна тема",
    themeAutomatic: "Автоматична тема за місцевим часом",
    themeManual: "Ручний вибір теми",
    dataError: "Помилка даних",
    latestYearLabel: (year: number) => `${year}`,
    chartPeriodFooter: (period: ChartPeriod, count: number) =>
      `${period} · ${count} РІЧНИХ СПОСТЕРЕЖЕНЬ`,
    thirtyYearFooter: (start: number, end: number, count: number) =>
      `${start}–${end} · ${count} СПОСТЕРЕЖЕНЬ`,
    rankedBy: (period: string) =>
      `СЕРЕДНЬОРІЧНЕ ЗРОСТАННЯ РЕАЛЬНОГО ВВП · ${period}`,
    languageLabel: "МОВА",
    themeLabel: "ТЕМА",
  },
};

function getInitialTheme(): Theme {
  try {
    const savedTheme = localStorage.getItem("geo-theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }
  } catch {
    // localStorage may be unavailable in some browser configurations.
  }

  const hour = new Date().getHours();

  return hour >= 7 && hour < 19 ? "light" : "dark";
}

function getInitialLanguage(): Language {
  try {
    return localStorage.getItem("geo-language") === "uk" ? "uk" : "en";
  } catch {
    return "en";
  }
}

function calculateCagr(
  startValue: number | null | undefined,
  endValue: number | null | undefined,
  years: number
): number | null {
  if (
    startValue === null ||
    startValue === undefined ||
    endValue === null ||
    endValue === undefined ||
    !Number.isFinite(startValue) ||
    !Number.isFinite(endValue) ||
    startValue <= 0 ||
    endValue <= 0 ||
    years <= 0
  ) {
    return null;
  }

  return (Math.pow(endValue / startValue, 1 / years) - 1) * 100;
}

function formatPercent(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return "—";

  const sign = value > 0 ? "+" : "";

  return `${sign}${value.toFixed(digits)}%`;
}

function getGrowthClass(value: number | null): string {
  if (value === null) return "neutral-text";
  return value < 0 ? "negative-text" : "positive-text";
}

function getCountryName(code: string, language: Language): string {
  return countryNames[code]?.[language] ?? code;
}

interface CountryRankingRow {
  code: string;
  name: string;
  flag: string;
  latestData: CountryYearData | null;
  growth1Y: number | null;
  growth5Y: number | null;
  growth10Y: number | null;
  growth30Y: number | null;
  rankValue: number | null;
}

function App() {
  const [selectedCountry, setSelectedCountry] = useState("USA");
  const [rankingPeriod, setRankingPeriod] = useState<RankingPeriod>("10Y");
  const chartPeriod = rankingPeriod;
  const [search, setSearch] = useState("");

  const [language, setLanguage] = useState<Language>(getInitialLanguage);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  const [economicData, setEconomicData] =
    useState<GlobalEconomicData | null>(null);

  const [dataStatus, setDataStatus] = useState<
    "LOADING" | "DATA LOADED" | "LOAD ERROR"
  >("LOADING");
  const [dataError, setDataError] = useState("");

  const t = translations[language];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("geo-theme", theme);
    } catch {
      // Continue without persistence if localStorage is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem("geo-language", language);
    } catch {
      // Continue without persistence if localStorage is unavailable.
    }
  }, [language]);

  useEffect(() => {
    async function loadData() {
      try {
        setDataStatus("LOADING");

        const data = await loadGlobalEconomicData();

        setEconomicData(data);
        setDataStatus("DATA LOADED");

        console.log("GLOBAL ECONOMIC DATA:", data);
        console.log("Country-year:", data.countryYear.length);
        console.log("GDP share:", data.gdpShare.length);
        console.log("Real GDP index:", data.realGdpIndex.length);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown error";

        setDataError(message);
        setDataStatus("LOAD ERROR");

        console.error("DATA LOADING ERROR:", error);
      }
    }

    loadData();
  }, []);

  const totalRecords = economicData
    ? economicData.countryYear.length +
      economicData.gdpShare.length +
      economicData.realGdpIndex.length
    : 0;

  const latestYear = useMemo(() => {
    if (!economicData || economicData.countryYear.length === 0) return 2025;

    return Math.max(...economicData.countryYear.map((row) => row.year));
  }, [economicData]);

  const earliestYear = useMemo(() => {
    if (!economicData || economicData.countryYear.length === 0) return 1995;

    return Math.min(...economicData.countryYear.map((row) => row.year));
  }, [economicData]);

  const countryYearMap = useMemo(() => {
    const map = new Map<string, Map<number, CountryYearData>>();

    if (!economicData) return map;

    for (const row of economicData.countryYear) {
      if (!map.has(row.country_iso3)) {
        map.set(row.country_iso3, new Map<number, CountryYearData>());
      }

      map.get(row.country_iso3)!.set(row.year, row);
    }

    return map;
  }, [economicData]);

  const rankingRows = useMemo<CountryRankingRow[]>(() => {
    if (!economicData) return [];

    return countries.map((country) => {
      const rows = countryYearMap.get(country.code);
      const latest = rows?.get(latestYear) ?? null;

      const start5 = rows?.get(latestYear - 5);
      const start10 = rows?.get(latestYear - 10);
      const start30 = rows?.get(latestYear - 30);

      const end = latest;

      const growth1Y =
        latest && Number.isFinite(latest.gdp_growth_pct)
          ? latest.gdp_growth_pct
          : null;

      const growth5Y =
        start5 && end
          ? calculateCagr(
              start5.gdp_constant_2015_usd,
              end.gdp_constant_2015_usd,
              5
            )
          : null;

      const growth10Y =
        start10 && end
          ? calculateCagr(
              start10.gdp_constant_2015_usd,
              end.gdp_constant_2015_usd,
              10
            )
          : null;

      const growth30Y =
        start30 && end
          ? calculateCagr(
              start30.gdp_constant_2015_usd,
              end.gdp_constant_2015_usd,
              30
            )
          : null;

      const values: Record<RankingPeriod, number | null> = {
        "1Y": growth1Y,
        "5Y": growth5Y,
        "10Y": growth10Y,
        "30Y": growth30Y,
      };

      return {
        code: country.code,
        name: getCountryName(country.code, language),
        flag: country.flag,
        latestData: latest,
        growth1Y,
        growth5Y,
        growth10Y,
        growth30Y,
        rankValue: values[rankingPeriod],
      };
    });
  }, [
    economicData,
    countryYearMap,
    latestYear,
    rankingPeriod,
    language,
  ]);

  const sortedRankingRows = useMemo(() => {
    return [...rankingRows].sort((a, b) => {
      if (a.rankValue === null && b.rankValue === null) {
        return a.name.localeCompare(b.name);
      }

      if (a.rankValue === null) return 1;
      if (b.rankValue === null) return -1;

      if (b.rankValue !== a.rankValue) {
        return b.rankValue - a.rankValue;
      }

      return a.name.localeCompare(b.name);
    });
  }, [rankingRows]);

  const filteredCountries = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return sortedRankingRows;

    return sortedRankingRows.filter((item) => {
      const englishName = countryNames[item.code]?.en ?? "";
      const ukrainianName = countryNames[item.code]?.uk ?? "";

      return `${item.name} ${item.code} ${englishName} ${ukrainianName}`
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [sortedRankingRows, search]);

  const countryData = useMemo(() => {
    if (!economicData) return [];

    return economicData.countryYear
      .filter((item) => item.country_iso3 === selectedCountry)
      .sort((a, b) => a.year - b.year);
  }, [economicData, selectedCountry]);

  const latestData = countryYearMap.get(selectedCountry)?.get(latestYear);

  const chartPeriodYears = chartPeriod === "1Y" ? 1 : Number(chartPeriod.slice(0, -1));
  const chartPeriodStartYear = latestYear - chartPeriodYears;
  const chartPeriodStartData = countryYearMap
    .get(selectedCountry)
    ?.get(chartPeriodStartYear);

  const chartPeriodAverageGrowth = chartPeriod === "1Y"
    ? latestData?.gdp_growth_pct ?? null
    : chartPeriodStartData && latestData
      ? calculateCagr(
          chartPeriodStartData.gdp_constant_2015_usd,
          latestData.gdp_constant_2015_usd,
          chartPeriodYears
        )
      : null;

  const chartData = useMemo(() => {
    const selectedRows = countryData.filter(
      (item) => item.year > chartPeriodStartYear && item.year <= latestYear,
    );

    return {
      years: selectedRows.map((item) => String(item.year)),
      values: selectedRows.map((item) => item.gdp_growth_pct),
    };
  }, [countryData, chartPeriodStartYear, latestYear]);

  const selectedCountryInfo = countries.find(
    (item) => item.code === selectedCountry
  );

  const chartColors =
    theme === "dark"
      ? {
          tooltipBg: "#172337",
          tooltipBorder: "#2b3d55",
          tooltipText: "#ffffff",
          axis: "#9aabc0",
          axisLine: "#28384e",
          splitLine: "#202f43",
          accent: "#35c6b1",
          border: "#13283a",
        }
      : {
          tooltipBg: "#ffffff",
          tooltipBorder: "#d5dfeb",
          tooltipText: "#172337",
          axis: "#64748b",
          axisLine: "#cbd5e1",
          splitLine: "#e6edf5",
          accent: "#159e8b",
          border: "#ffffff",
        };

  const chartOption = useMemo(
    () => ({
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: chartColors.tooltipBg,
        borderColor: chartColors.tooltipBorder,
        textStyle: { color: chartColors.tooltipText },
        valueFormatter: (value: number) => `${value.toFixed(2)}%`,
      },
      grid: {
        left: 58,
        right: 22,
        top: 30,
        bottom: 38,
      },
      xAxis: {
        type: "category",
        data: chartData.years,
        boundaryGap: false,
        axisLine: { lineStyle: { color: chartColors.axisLine } },
        axisLabel: {
          color: chartColors.axis,
          fontSize: 10,
          interval: chartPeriod === "30Y" ? 4 : 0,
        },
      },
      yAxis: {
        type: "value",
        name: t.annualPercent,
        nameTextStyle: {
          color: chartColors.axis,
          fontSize: 10,
        },
        splitLine: {
          lineStyle: { color: chartColors.splitLine },
        },
        axisLabel: {
          color: chartColors.axis,
          fontSize: 10,
          formatter: "{value}%",
        },
      },
      series: [
        {
          name: t.realGdpGrowth,
          type: "line",
          smooth: true,
          data: chartData.values,
          symbol: chartPeriod === "30Y" ? "none" : "circle",
          symbolSize: 7,
          lineStyle: { width: 3, color: chartColors.accent },
          itemStyle: {
            color: chartColors.accent,
            borderColor: chartColors.border,
            borderWidth: 2,
          },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {
                  offset: 0,
                  color:
                    theme === "dark"
                      ? "rgba(53,198,177,0.28)"
                      : "rgba(21,158,139,0.20)",
                },
                {
                  offset: 1,
                  color:
                    theme === "dark"
                      ? "rgba(53,198,177,0.01)"
                      : "rgba(21,158,139,0.01)",
                },
              ],
            },
          },
        },
      ],
    }),
    [chartData, chartPeriod, chartColors, t, theme]
  );

  const chartFooter = useMemo(() => {
    const firstDisplayedYear = chartData.years[0]
      ? Number(chartData.years[0])
      : latestYear;
    const lastDisplayedYear = chartData.years[chartData.years.length - 1]
      ? Number(chartData.years[chartData.years.length - 1])
      : latestYear;
    const observationsLabel = language === "uk"
      ? "РІЧНИХ СПОСТЕРЕЖЕНЬ"
      : "ANNUAL OBSERVATIONS";

    return `${firstDisplayedYear}–${lastDisplayedYear} · ${chartData.years.length} ${observationsLabel}`;
  }, [chartData.years, latestYear, language]);

  const periodOptions: { value: RankingPeriod; label: string }[] = [
    { value: "1Y", label: String(latestYear) },
    { value: "5Y", label: t.fiveYears },
    { value: "10Y", label: t.tenYears },
    { value: "30Y", label: t.thirtyYears },
  ];

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Globe2 size={23} />
          </div>
          <div>
            <div className="brand-name">
              GLOBAL<span> OBSERVATORY</span>
            </div>
            <div className="brand-caption">ECONOMIC INTELLIGENCE</div>
          </div>
        </div>

        <div className="nav-label">{t.workspace}</div>

        <nav className="navigation">
          <a className="nav-item active" href="#overview">
            <LayoutDashboard size={18} /> {t.overview}
          </a>
          <a className="nav-item" href="#countries">
            <Globe2 size={18} /> {t.countryProfiles}
          </a>
          <a className="nav-item" href="#comparison">
            <BarChart3 size={18} /> {t.countryComparison}
          </a>
          <a className="nav-item" href="#indicators">
            <LineChart size={18} /> {t.indicators}
          </a>
          <a className="nav-item" href="#insights">
            <Activity size={18} /> {t.research}
          </a>
        </nav>

        <div className="nav-label data-label">{t.dataSources}</div>

        <div className="source-card">
          <div className="source-status">
            <span className="status-dot" />{" "}
            {dataStatus === "LOADING"
              ? t.loading
              : dataStatus === "DATA LOADED"
                ? t.dataLoaded
                : t.loadError}
          </div>

          <div className="source-name">World Bank Open Data</div>

          <div className="source-description">
            {dataStatus === "DATA LOADED"
              ? `${totalRecords.toLocaleString()} ${t.observationsLoaded}`
              : dataStatus === "LOAD ERROR"
                ? dataError
                : t.loadingDescription}
          </div>
        </div>

        <div className="sidebar-bottom">
          <a className="nav-item" href="#settings">
            <Settings size={18} /> {t.settings}
          </a>
          <div className="version">
            GLOBAL ECONOMIC OBSERVATORY <span>v0.1.0</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            {t.workspaceBreadcrumb} <span>/</span>{" "}
            <strong>{t.globalOverview}</strong>
          </div>

          <div className="topbar-right">
            <div className="topbar-controls">
              <div className="theme-switch" title={t.themeManual}>
                <button
                  className={`icon-control ${theme === "light" ? "active" : ""}`}
                  onClick={() => setTheme("light")}
                  aria-label={t.lightTheme}
                  title={t.lightTheme}
                >
                  <Sun size={15} />
                </button>
                <button
                  className={`icon-control ${theme === "dark" ? "active" : ""}`}
                  onClick={() => setTheme("dark")}
                  aria-label={t.darkTheme}
                  title={t.darkTheme}
                >
                  <Moon size={15} />
                </button>
              </div>

              <div className="language-switch" title={t.languageLabel}>
                <button
                  className={language === "en" ? "active" : ""}
                  onClick={() => setLanguage("en")}
                  aria-label={t.languageEnglish}
                >
                  🇬🇧 EN
                </button>
                <button
                  className={language === "uk" ? "active" : ""}
                  onClick={() => setLanguage("uk")}
                  aria-label={t.languageUkrainian}
                >
                  🇺🇦 УКР
                </button>
              </div>
            </div>

            <div className="live-indicator">
              <span className="status-dot" /> {t.systemActive}
            </div>
            <div className="avatar">GO</div>
          </div>
        </header>

        <div className="dashboard" id="overview">
          <section className="page-heading">
            <div>
              <div className="eyebrow">{t.globalMonitor}</div>
              <h1>
                {t.globalOverview}<span>.</span>
              </h1>
              <p>{t.overviewDescription}</p>
            </div>

            <div className="updated-box">
              <span>{t.dataCoverage}</span>
              <strong>15 {t.countries}</strong>
              <small>
                {earliestYear} — {latestYear}
              </small>
            </div>
          </section>

          <section className="stats-grid overview-summary-grid">
            <StatCard
              title={language === "en" ? "COUNTRIES COVERED" : "КРАЇНИ В ОГЛЯДІ"}
              value="15"
              detail={t.acrossContinents}
              icon={<Globe2 />}
            />

            <div className="panel stat-card indicators-card">
              <div className="stat-top">
                <span>{t.indicatorsCount}</span>
                <div className="stat-icon"><Activity /></div>
              </div>
              <ul className="indicator-list">
                {t.indicatorDescriptions.map((item) => (
                  <li key={item.name}>
                    <strong>{item.name}</strong>
                    <span>{item.description}</span>
                  </li>
                ))}
              </ul>
            </div>

            <StatCard
              title={t.dataPeriod}
              value={`${earliestYear}–${latestYear}`}
              detail={`${latestYear - earliestYear + 1} ${t.years}`}
              icon={<Wallet />}
            />
          </section>

          <section className="content-grid">
            <div className="panel chart-panel">
              <div className="panel-header">
                <div>
                  <div className="panel-kicker">{t.chartQuestion}</div>
                  <h2>{t.annualRealGdpGrowth}</h2>
                </div>

                <div className="chart-controls">
                  <div className="country-select">
                    <span>{selectedCountryInfo?.flag}</span>

                    <select
                      value={selectedCountry}
                      onChange={(e) => setSelectedCountry(e.target.value)}
                      aria-label={t.country}
                    >
                      {countries.map((item) => (
                        <option key={item.code} value={item.code}>
                          {getCountryName(item.code, language)}
                        </option>
                      ))}
                    </select>

                  </div>

                  <select
                    className="period-select"
                    value={rankingPeriod}
                    onChange={(e) =>
                      setRankingPeriod(e.target.value as RankingPeriod)
                    }
                    aria-label="Chart period"
                  >
                    <option value="1Y">{latestYear}</option>
                    <option value="5Y">{t.fiveYears}</option>
                    <option value="10Y">{t.tenYears}</option>
                    <option value="30Y">{t.thirtyYears}</option>
                  </select>
                </div>
              </div>

              <div className="chart-summary">
                <div>
                  <div className="ranking-period-label">
                    {t.averageGrowthLabel(chartPeriod, latestYear)}
                  </div>
                  <div className="chart-value">
                    {chartPeriodAverageGrowth === null
                      ? "—"
                      : `${chartPeriodAverageGrowth > 0 ? "+" : ""}${chartPeriodAverageGrowth.toFixed(1)}`}
                    <span>%</span>
                  </div>
                </div>

                <div
                  className={`change ${
                    chartPeriodAverageGrowth === null
                      ? "neutral-text"
                      : chartPeriodAverageGrowth < 0
                        ? "negative-text"
                        : "positive-text"
                  }`}
                >
                  {chartPeriodAverageGrowth !== null &&
                    (chartPeriodAverageGrowth < 0 ? (
                      <ArrowDownRight size={16} />
                    ) : (
                      <ArrowUpRight size={16} />
                    ))}
                  {chartPeriodStartYear}–{latestYear}
                </div>
              </div>

              {economicData ? (
                <ReactECharts
                  option={chartOption}
                  style={{ height: 285, width: "100%" }}
                  notMerge
                />
              ) : (
                <div className="chart-loading">
                  {dataStatus === "LOAD ERROR"
                    ? `${t.dataError}: ${dataError}`
                    : t.loadingChart}
                </div>
              )}

              <div className="chart-footer">
                <span>{t.source}</span>
                <span>{chartFooter}</span>
              </div>
            </div>

            <div className="panel country-panel" id="countries">
              <div className="panel-header">
                <div>
                  <div className="panel-kicker">{t.countryQuestion}</div>
                  <h2>{t.growthRanking}</h2>
                </div>
                <span className="count-badge">{filteredCountries.length}</span>
              </div>

              <div className="ranking-period-area">
                <span className="ranking-period-label">{t.rankingBy}</span>
                <div className="ranking-periods">
                  {periodOptions.map((option) => (
                    <button
                      key={option.value}
                      className={
                        rankingPeriod === option.value
                          ? "ranking-period-button active"
                          : "ranking-period-button"
                      }
                      onClick={() => setRankingPeriod(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="search-box">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.searchCountries}
                />
              </div>

              <div className="country-list">
                {filteredCountries.map((item, index) => (
                  <button
                    className={`country-row ${
                      selectedCountry === item.code ? "selected" : ""
                    }`}
                    key={item.code}
                    onClick={() => setSelectedCountry(item.code)}
                  >
                    <span className="country-rank">
                      {item.rankValue === null ? "—" : index + 1}
                    </span>

                    <span className="country-flag">{item.flag}</span>

                    <span className="country-name">
                      {item.name}
                      <small>
                        {item.code} · {latestYear}
                      </small>
                    </span>

                    <span
                      className={`country-growth ${getGrowthClass(item.rankValue)}`}
                    >
                      {formatPercent(item.rankValue, 1)}
                    </span>
                  </button>
                ))}

                {filteredCountries.length === 0 && (
                  <div className="empty-state">{t.noCountries}</div>
                )}
              </div>

              <div className="panel-footer">
                {t.rankedBy(rankingPeriod === "1Y" ? String(latestYear) : rankingPeriod)}
              </div>
            </div>
          </section>

          {economicData && (
            <GlobalGdpRanking
              data={economicData}
              language={language}
              theme={theme}
            />
          )}

          {economicData && (
            <ShareOfWorldGDP
              data={economicData}
              language={language}
              theme={theme}
            />
          )}

          {economicData && (
            <RealGdpIndex
              data={economicData}
              language={language}
              theme={theme}
            />
          )}

          <section className="panel table-panel" id="comparison">
            <div className="panel-header">
              <div>
                <div className="panel-kicker">
                  {t.performanceQuestion}
                </div>
                <h2>{t.performanceTitle}</h2>
                <p>{t.performanceDescription}</p>
              </div>

              <button
                className="outline-button"
                onClick={() => setSearch("")}
              >
                {t.resetSearch}
              </button>
            </div>

            <div className="table-scroll">
              <table className="performance-table">
                <thead>
                  <tr>
                    <th>{t.rank}</th>
                    <th>{t.country}</th>
                    <th className="growth-heading">{latestYear}</th>
                    <th>{t.fiveYearCagr}</th>
                    <th>{t.tenYearCagr}</th>
                    <th>{t.thirtyYearCagr}</th>
                    <th>{t.population}</th>
                  </tr>
                </thead>

                <tbody>
                  {sortedRankingRows.map((item, index) => {
                    const row = item.latestData;

                    return (
                      <tr
                        key={item.code}
                        onClick={() => setSelectedCountry(item.code)}
                        className={
                          selectedCountry === item.code
                            ? "selected-table-row"
                            : ""
                        }
                      >
                        <td className="rank-cell">
                          {item.rankValue === null ? "—" : index + 1}
                        </td>

                        <td>
                          <span className="table-country">
                            <span className="table-flag">{item.flag}</span>
                            <strong>{item.name}</strong>
                            <small>{item.code}</small>
                          </span>
                        </td>

                        <td
                          className={`table-growth ${getGrowthClass(item.growth1Y)}`}
                        >
                          {formatPercent(item.growth1Y)}
                        </td>

                        <td
                          className={`table-growth ${getGrowthClass(item.growth5Y)}`}
                        >
                          {formatPercent(item.growth5Y)}
                        </td>

                        <td
                          className={`table-growth ${getGrowthClass(item.growth10Y)}`}
                        >
                          {formatPercent(item.growth10Y)}
                        </td>

                        <td
                          className={`table-growth ${getGrowthClass(item.growth30Y)}`}
                        >
                          {formatPercent(item.growth30Y)}
                        </td>

                        <td className="numeric-cell">
                          {row
                            ? Math.round(row.population).toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="table-note">
              <p>{t.tableNote}</p>
            </div>
          </section>

          <footer className="dashboard-footer">
            <span>GLOBAL ECONOMIC OBSERVATORY © 2026</span>
            <span>{t.footer}</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  detail,
  icon,
}: {
  title: string;
  value: string;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <div className="panel stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <div className="stat-icon">{icon}</div>
      </div>

      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}

export default App;
