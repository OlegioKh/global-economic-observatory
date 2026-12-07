
import { useMemo, useState } from "react";
import ReactECharts from "echarts-for-react";

import type { GlobalEconomicData } from "../types/economic";

type Language = "en" | "uk";
type Theme = "light" | "dark";

interface Props {
  data: GlobalEconomicData;
  language: Language;
  theme: Theme;
}

const countries = [
  { code: "USA", en: "United States", uk: "США", flag: "🇺🇸" },
  { code: "CHN", en: "China", uk: "Китай", flag: "🇨🇳" },
  { code: "RUS", en: "Russia", uk: "Росія", flag: "🇷🇺" },
  { code: "FRA", en: "France", uk: "Франція", flag: "🇫🇷" },
  { code: "DEU", en: "Germany", uk: "Німеччина", flag: "🇩🇪" },
  { code: "ITA", en: "Italy", uk: "Італія", flag: "🇮🇹" },
  { code: "IND", en: "India", uk: "Індія", flag: "🇮🇳" },
  { code: "EGY", en: "Egypt", uk: "Єгипет", flag: "🇪🇬" },
  { code: "CAN", en: "Canada", uk: "Канада", flag: "🇨🇦" },
  { code: "BRA", en: "Brazil", uk: "Бразилія", flag: "🇧🇷" },
  { code: "AUS", en: "Australia", uk: "Австралія", flag: "🇦🇺" },
  { code: "JPN", en: "Japan", uk: "Японія", flag: "🇯🇵" },
  { code: "KOR", en: "South Korea", uk: "Південна Корея", flag: "🇰🇷" },
  { code: "VNM", en: "Vietnam", uk: "В'єтнам", flag: "🇻🇳" },
  { code: "UKR", en: "Ukraine", uk: "Україна", flag: "🇺🇦" },
];

const labels = {
  en: {
    question: "HOW HAS EACH COUNTRY'S SHARE OF THE WORLD ECONOMY CHANGED?",
    title: "Share of World GDP",
    description:
      "A country's share of world GDP, measured in US dollars at each year's prices. Changes also reflect prices and exchange rates.",
    country: "SELECT COUNTRY",
    latestShare: "LATEST SHARE",
    changeSince1995: "CHANGE SINCE 1995",
    percentagePoints: "percentage points",
    source: "Source: World Bank - World Development Indicators",
    noData: "No data available for this country.",
    chartName: "Share of world GDP",
    year: "Year",
  },
  uk: {
    question: "ЯК ЗМІНЮВАЛАСЯ ЧАСТКА КРАЇН У СВІТОВІЙ ЕКОНОМІЦІ?",
    title: "Частка у світовому ВВП",
    description:
      "Частка країни у світовому ВВП у доларах США за цінами відповідного року. На зміну впливають також ціни та валютні курси.",
    country: "ОБРАТИ КРАЇНУ",
    latestShare: "ОСТАННЯ ЧАСТКА",
    changeSince1995: "ЗМІНА З 1995 РОКУ",
    percentagePoints: "відсоткових пунктів",
    source: "Джерело: Світовий банк — World Development Indicators",
    noData: "Немає даних для цієї країни.",
    chartName: "Частка світового ВВП",
    year: "Рік",
  },
};

function formatChange(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)} pp`;
}

export default function ShareOfWorldGDP({
  data,
  language,
  theme,
}: Props) {
  const t = labels[language];

  const [selectedCountry, setSelectedCountry] = useState("CHN");

  const countryRows = useMemo(() => {
    return data.gdpShare
      .filter((row) => row.country_iso3 === selectedCountry)
      .sort((a, b) => a.year - b.year);
  }, [data, selectedCountry]);

  const firstObservation = countryRows[0];
  const latestObservation = countryRows[countryRows.length - 1];

  const changeSinceStart =
    firstObservation && latestObservation
      ? latestObservation.gdp_share_world_pct -
        firstObservation.gdp_share_world_pct
      : null;

  const selectedCountryInfo = countries.find(
    (country) => country.code === selectedCountry
  );

  const chartColors =
    theme === "dark"
      ? {
          axis: "#9aabc0",
          axisLine: "#28384e",
          splitLine: "#202f43",
          accent: "#35c6b1",
          tooltipBg: "#172337",
          tooltipBorder: "#2b3d55",
          tooltipText: "#ffffff",
          border: "#13283a",
        }
      : {
          axis: "#64748b",
          axisLine: "#cbd5e1",
          splitLine: "#e6edf5",
          accent: "#159e8b",
          tooltipBg: "#ffffff",
          tooltipBorder: "#d5dfeb",
          tooltipText: "#172337",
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
        right: 25,
        top: 25,
        bottom: 38,
      },
      xAxis: {
        type: "category",
        data: countryRows.map((row) => String(row.year)),
        boundaryGap: false,
        axisLine: {
          lineStyle: { color: chartColors.axisLine },
        },
        axisLabel: {
          color: chartColors.axis,
          fontSize: 10,
          interval: 4,
        },
      },
      yAxis: {
        type: "value",
        name: "%",
        min: 0,
        nameTextStyle: {
          color: chartColors.axis,
          fontSize: 10,
        },
        axisLabel: {
          color: chartColors.axis,
          fontSize: 10,
          formatter: "{value}%",
        },
        splitLine: {
          lineStyle: { color: chartColors.splitLine },
        },
      },
      series: [
        {
          name: t.chartName,
          type: "line",
          smooth: true,
          data: countryRows.map((row) => row.gdp_share_world_pct),
          symbol: "circle",
          symbolSize: 6,
          lineStyle: {
            width: 3,
            color: chartColors.accent,
          },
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
                      ? "rgba(53,198,177,0.25)"
                      : "rgba(21,158,139,0.18)",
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
    [countryRows, chartColors, t, theme]
  );

  return (
    <section className="panel chart-panel">
      <div className="panel-header">
        <div>
          <div className="panel-kicker">{t.question}</div>
          <h2>{t.title}</h2>
          <p>{t.description}</p>
        </div>

        <div className="chart-controls">
          <label
            className="ranking-period-label"
            htmlFor="share-country-select"
          >
            {t.country}
          </label>

          <div className="country-select">
            <span>{selectedCountryInfo?.flag}</span>
            <select
              id="share-country-select"
              value={selectedCountry}
              onChange={(event) => setSelectedCountry(event.target.value)}
              aria-label={t.country}
            >
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {language === "en" ? country.en : country.uk}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {countryRows.length > 0 ? (
        <>
          <div className="chart-summary">
            <div>
              <div className="ranking-period-label">{t.latestShare}</div>
              <div className="chart-value">
                {latestObservation?.gdp_share_world_pct.toFixed(2) ?? "—"}
                <span>%</span>
              </div>
              <div className="change">
                {latestObservation?.year ?? "—"}
              </div>
            </div>

            <div>
              <div className="ranking-period-label">
                {t.changeSince1995}
              </div>
              <div
                className={`chart-value ${
                  changeSinceStart === null
                    ? "neutral-text"
                    : changeSinceStart < 0
                      ? "negative-text"
                      : "positive-text"
                }`}
              >
                {changeSinceStart === null
                  ? "—"
                  : formatChange(changeSinceStart)}
              </div>
              <div className="change">
                {firstObservation?.year}–{latestObservation?.year}
              </div>
            </div>
          </div>

          <ReactECharts
            option={chartOption}
            style={{ height: 300, width: "100%" }}
            notMerge
          />
        </>
      ) : (
        <div className="empty-state">{t.noData}</div>
      )}

      <div className="chart-footer">
        <span>{t.source}</span>
        <span>
          {selectedCountryInfo?.flag} {selectedCountryInfo?.[
            language
          ]} · {countryRows.length} observations
        </span>
      </div>
    </section>
  );
}
