
import { useMemo, useState } from "react";
import ReactECharts from "echarts-for-react";
import type { GlobalEconomicData } from "../types/economic";

interface RealGdpIndexProps {
  data: GlobalEconomicData;
  language: "en" | "uk";
  theme: "dark" | "light";
}

const countries = [
  { iso3: "USA", flag: "🇺🇸", en: "United States", uk: "США" },
  { iso3: "CHN", flag: "🇨🇳", en: "China", uk: "Китай" },
  { iso3: "RUS", flag: "🇷🇺", en: "Russia", uk: "Росія" },
  { iso3: "FRA", flag: "🇫🇷", en: "France", uk: "Франція" },
  { iso3: "DEU", flag: "🇩🇪", en: "Germany", uk: "Німеччина" },
  { iso3: "ITA", flag: "🇮🇹", en: "Italy", uk: "Італія" },
  { iso3: "IND", flag: "🇮🇳", en: "India", uk: "Індія" },
  { iso3: "EGY", flag: "🇪🇬", en: "Egypt", uk: "Єгипет" },
  { iso3: "CAN", flag: "🇨🇦", en: "Canada", uk: "Канада" },
  { iso3: "BRA", flag: "🇧🇷", en: "Brazil", uk: "Бразилія" },
  { iso3: "AUS", flag: "🇦🇺", en: "Australia", uk: "Австралія" },
  { iso3: "JPN", flag: "🇯🇵", en: "Japan", uk: "Японія" },
  { iso3: "KOR", flag: "🇰🇷", en: "South Korea", uk: "Південна Корея" },
  { iso3: "VNM", flag: "🇻🇳", en: "Vietnam", uk: "В'єтнам" },
  { iso3: "UKR", flag: "🇺🇦", en: "Ukraine", uk: "Україна" },
];

export default function RealGdpIndex({
  data,
  language,
  theme,
}: RealGdpIndexProps) {
  const [selectedCountry, setSelectedCountry] = useState("CHN");

  const isDark = theme === "dark";

  const selectedCountryInfo = countries.find(
    (country) => country.iso3 === selectedCountry,
  );

  const countryData = useMemo(() => {
    return data.realGdpIndex
      .filter((item) => item.country_iso3 === selectedCountry)
      .sort((a, b) => a.year - b.year);
  }, [data.realGdpIndex, selectedCountry]);

  const firstValue = countryData[0];
  const latestValue = countryData[countryData.length - 1];

  const growthSinceBase =
    firstValue && latestValue
      ? latestValue.real_gdp_index_1995_100 - 100
      : null;

  const latestIndex = latestValue?.real_gdp_index_1995_100;

  const labels = {
    en: {
      eyebrow: "LONG-TERM ECONOMIC DEVELOPMENT",
      title: "How has the size of each economy changed since 1995, excluding inflation?",
      subtitle: "Real GDP index: 1995 = 100. Values are adjusted to remove the effect of inflation.",
      country: "Country",
      latest: "Latest index",
      change: "Change since 1995",
      year: "Year",
      index: "Real GDP index",
      noData: "No data available for this country.",
      source: "Source: World Bank",
    },
    uk: {
      eyebrow: "ДОВГОСТРОКОВИЙ ЕКОНОМІЧНИЙ РОЗВИТОК",
      title: "Як змінився обсяг економіки з 1995 року без урахування інфляції?",
      subtitle: "Індекс реального ВВП: 1995 рік = 100. Показник очищено від впливу інфляції.",
      country: "Країна",
      latest: "Останній індекс",
      change: "Зміна з 1995 року",
      year: "Рік",
      index: "Індекс реального ВВП",
      noData: "Дані для цієї країни відсутні.",
      source: "Джерело: Світовий банк",
    },
  }[language];

  const textColor = isDark ? "#e5e7eb" : "#1f2937";
  const mutedColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "#263449" : "#e2e8f0";
  const accentColor = "#22c5b5";

  const chartOptions = useMemo(
    () => ({
      backgroundColor: "transparent",
      animation: true,
      grid: {
        left: 55,
        right: 25,
        top: 35,
        bottom: 45,
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: isDark ? "#172235" : "#ffffff",
        borderColor: gridColor,
        textStyle: { color: textColor },
        formatter: (params: Array<{ axisValue: number; value: number }>) => {
          const point = params[0];
          return `${labels.year}: ${point.axisValue}<br/>${labels.index}: <b>${Number(point.value).toFixed(1)}</b>`;
        },
      },
      xAxis: {
        type: "category",
        data: countryData.map((item) => item.year),
        boundaryGap: false,
        axisLine: { lineStyle: { color: gridColor } },
        axisLabel: { color: mutedColor },
        axisTick: { show: false },
      },
      yAxis: {
        type: "value",
        min: 0,
        name: labels.index,
        nameTextStyle: { color: mutedColor, padding: [0, 0, 8, 0] },
        axisLabel: {
          color: mutedColor,
          formatter: (value: number) => value.toFixed(0),
        },
        splitLine: { lineStyle: { color: gridColor, type: "dashed" } },
      },
      series: [
        {
          name: labels.index,
          type: "line",
          data: countryData.map((item) =>
            Number(item.real_gdp_index_1995_100.toFixed(2)),
          ),
          smooth: 0.2,
          showSymbol: false,
          lineStyle: { width: 3, color: accentColor },
          itemStyle: { color: accentColor },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(34, 197, 181, 0.25)" },
                { offset: 1, color: "rgba(34, 197, 181, 0.01)" },
              ],
            },
          },
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: {
              color: mutedColor,
              type: "dashed",
              width: 1,
            },
            data: [{ yAxis: 100 }],
            label: {
              formatter: "1995 = 100",
              color: mutedColor,
              position: "insideEndTop",
            },
          },
        },
      ],
    }),
    [
      countryData,
      gridColor,
      isDark,
      labels.index,
      labels.year,
      mutedColor,
      textColor,
    ],
  );

  return (
    <section
      className="panel"
      style={{
        marginBottom: 24,
        padding: 24,
        background: isDark ? "#111c2e" : "#ffffff",
        border: `1px solid ${isDark ? "#263449" : "#e2e8f0"}`,
        borderRadius: 16,
      }}
    >
      <div
        style={{
          color: accentColor,
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 1.2,
          marginBottom: 10,
        }}
      >
        {labels.eyebrow}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 20,
          flexWrap: "wrap",
          marginBottom: 22,
        }}
      >
        <div>
          <h2
            style={{
              color: textColor,
              fontSize: 20,
              fontWeight: 650,
              margin: 0,
            }}
          >
            {labels.title}
          </h2>
          <div
            style={{
              color: mutedColor,
              fontSize: 13,
              marginTop: 8,
            }}
          >
            {labels.subtitle}
          </div>
        </div>

        <label
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 7,
            color: mutedColor,
            fontSize: 12,
            minWidth: 190,
          }}
        >
          {labels.country}
          <select
            value={selectedCountry}
            onChange={(event) => setSelectedCountry(event.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: 8,
              border: `1px solid ${gridColor}`,
              background: isDark ? "#172235" : "#f8fafc",
              color: textColor,
              fontSize: 13,
            }}
          >
            {countries.map((country) => (
              <option key={country.iso3} value={country.iso3}>
                {country.flag} {country[language]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 14,
          marginBottom: 16,
        }}
      >
        <div
          style={{
            padding: 16,
            borderRadius: 10,
            background: isDark ? "#172235" : "#f8fafc",
          }}
        >
          <div style={{ color: mutedColor, fontSize: 12 }}>
            {labels.latest}
          </div>
          <div
            style={{
              color: textColor,
              fontSize: 25,
              fontWeight: 700,
              marginTop: 7,
            }}
          >
            {latestIndex !== undefined ? latestIndex.toFixed(1) : "—"}
          </div>
          <div style={{ color: mutedColor, fontSize: 11, marginTop: 4 }}>
            {latestValue?.year ?? ""}
          </div>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: 10,
            background: isDark ? "#172235" : "#f8fafc",
          }}
        >
          <div style={{ color: mutedColor, fontSize: 12 }}>
            {labels.change}
          </div>
          <div
            style={{
              color:
                growthSinceBase === null
                  ? textColor
                  : growthSinceBase >= 0
                    ? "#22c5b5"
                    : "#ef7777",
              fontSize: 25,
              fontWeight: 700,
              marginTop: 7,
            }}
          >
            {growthSinceBase === null
              ? "—"
              : `${growthSinceBase >= 0 ? "+" : ""}${growthSinceBase.toFixed(1)}%`}
          </div>
          <div style={{ color: mutedColor, fontSize: 11, marginTop: 4 }}>
            {selectedCountryInfo?.[language] ?? ""}
          </div>
        </div>
      </div>

      {countryData.length > 0 ? (
        <ReactECharts
          option={chartOptions}
          style={{ height: 390, width: "100%" }}
          notMerge
          lazyUpdate
          theme={isDark ? "dark" : undefined}
        />
      ) : (
        <div style={{ color: mutedColor, padding: 40, textAlign: "center" }}>
          {labels.noData}
        </div>
      )}

      <div
        style={{
          color: mutedColor,
          fontSize: 11,
          textAlign: "right",
          marginTop: 8,
        }}
      >
        {labels.source}
      </div>
    </section>
  );
}
