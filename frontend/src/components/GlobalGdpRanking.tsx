import { useEffect, useMemo, useState } from "react";
import ReactECharts from "echarts-for-react";
import type { GlobalEconomicData } from "../types/economic";

type Language = "en" | "uk";
type Theme = "light" | "dark";

interface Props {
  data: GlobalEconomicData;
  language: Language;
  theme: Theme;
}

const countryInfo: Record<string, { en: string; uk: string; flag: string; flagCode: string }> = {
  USA: { en: "United States", uk: "США", flag: "🇺🇸", flagCode: "us" },
  CHN: { en: "China", uk: "Китай", flag: "🇨🇳", flagCode: "cn" },
  RUS: { en: "Russia", uk: "Росія", flag: "🇷🇺", flagCode: "ru" },
  FRA: { en: "France", uk: "Франція", flag: "🇫🇷", flagCode: "fr" },
  DEU: { en: "Germany", uk: "Німеччина", flag: "🇩🇪", flagCode: "de" },
  ITA: { en: "Italy", uk: "Італія", flag: "🇮🇹", flagCode: "it" },
  IND: { en: "India", uk: "Індія", flag: "🇮🇳", flagCode: "in" },
  EGY: { en: "Egypt", uk: "Єгипет", flag: "🇪🇬", flagCode: "eg" },
  CAN: { en: "Canada", uk: "Канада", flag: "🇨🇦", flagCode: "ca" },
  BRA: { en: "Brazil", uk: "Бразилія", flag: "🇧🇷", flagCode: "br" },
  AUS: { en: "Australia", uk: "Австралія", flag: "🇦🇺", flagCode: "au" },
  JPN: { en: "Japan", uk: "Японія", flag: "🇯🇵", flagCode: "jp" },
  KOR: { en: "South Korea", uk: "Південна Корея", flag: "🇰🇷", flagCode: "kr" },
  VNM: { en: "Vietnam", uk: "В'єтнам", flag: "🇻🇳", flagCode: "vn" },
  UKR: { en: "Ukraine", uk: "Україна", flag: "🇺🇦", flagCode: "ua" },
};

const countryColors: Record<string, string> = {
  USA: "#3b82f6",
  CHN: "#ef4444",
  RUS: "#94a3b8",
  FRA: "#6366f1",
  DEU: "#eab308",
  ITA: "#22c55e",
  IND: "#f97316",
  EGY: "#a855f7",
  CAN: "#ec4899",
  BRA: "#84cc16",
  AUS: "#06b6d4",
  JPN: "#f43f5e",
  KOR: "#8b5cf6",
  VNM: "#14b8a6",
  UKR: "#0ea5e9",
};

const labels = {
  en: {
    question: "WHICH ARE THE WORLD'S LARGEST ECONOMIES?",
    title: "Global GDP Ranking",
    description: "Countries ranked by the size of their economies, measured in current US dollars",
    year: "YEAR",
    country: "COUNTRY",
    gdp: "GDP AND CHANGE FROM PREVIOUS YEAR",
    share: "SHARE OF WORLD GDP",
    rank: "RANK",
    source: "Source: World Bank — World Development Indicators",
    noData: "No data available for the selected year.",
    chartTitle: "GDP by country",
    play: "Play",
    pause: "Pause",
    speed: "Playback speed",
    oneSecond: "1 sec / year",
    twoSeconds: "2 sec / year",
    previous: "Previous year",
    next: "Next year",
    start: "Start animation",
    currentYear: "YEAR",
  },
  uk: {
    question: "ЯКІ КРАЇНИ МАЮТЬ НАЙБІЛЬШІ ЕКОНОМІКИ СВІТУ?",
    title: "Рейтинг економік світу",
    description: "Країни за розміром економіки, виміряним у доларах США за цінами відповідного року",
    year: "РІК",
    country: "КРАЇНА",
    gdp: "ВВП ТА ЗМІНА ДО ПОПЕРЕДНЬОГО РОКУ",
    share: "ЧАСТКА СВІТОВОГО ВВП",
    rank: "МІСЦЕ",
    source: "Джерело: Світовий банк — World Development Indicators",
    noData: "Немає даних за обраний рік.",
    chartTitle: "ВВП за країнами",
    play: "Відтворити",
    pause: "Пауза",
    speed: "Швидкість відтворення",
    oneSecond: "1 сек / рік",
    twoSeconds: "2 сек / рік",
    previous: "Попередній рік",
    next: "Наступний рік",
    start: "Почати анімацію",
    currentYear: "РІК",
  },
};

interface RankingItem {
  code: string;
  name: string;
  flag: string;
  flagUrl: string;
  gdp: number;
  previousGdp: number | null;
  changePct: number | null;
  share: number | null;
}

function formatGdp(value: number): string {
  if (value >= 1_000_000_000_000) return `$${(value / 1_000_000_000_000).toFixed(1)}T`;
  return `$${(value / 1_000_000_000).toFixed(1)}B`;
}

function formatChange(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export default function GlobalGdpRanking({ data, language, theme }: Props) {
  const t = labels[language];
  const availableYears = useMemo(
    () => Array.from(new Set(data.countryYear.map((row) => row.year))).sort((a, b) => a - b),
    [data.countryYear],
  );
  const earliestYear = availableYears[0] ?? 1995;
  const latestYear = availableYears[availableYears.length - 1] ?? 2025;
  const [animationPosition, setAnimationPosition] = useState(latestYear);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1000 | 2000>(1000);
  const selectedYear = Math.min(latestYear, Math.floor(animationPosition));
  const progress = latestYear > earliestYear
    ? ((animationPosition - earliestYear) / (latestYear - earliestYear)) * 100
    : 0;

  // Advance the timeline continuously. One animation second represents one data year.
  useEffect(() => {
    if (!isPlaying) return;

    const startingPosition = animationPosition;
    let startTime: number | null = null;
    let frameId = 0;

    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const nextPosition = Math.min(latestYear, startingPosition + elapsed / playbackSpeed);
      setAnimationPosition(nextPosition);

      if (nextPosition >= latestYear) {
        setIsPlaying(false);
        return;
      }
      frameId = window.requestAnimationFrame(animate);
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [isPlaying, playbackSpeed, latestYear]);

  const ranking = useMemo<RankingItem[]>(() => {
    const fraction = animationPosition - selectedYear;
    const shareByYear = new Map<string, number>();
    const nextShareByYear = new Map<string, number>();
    const previousGdpByCountry = new Map<string, number>();
    const nextPreviousGdpByCountry = new Map<string, number>();

    for (const row of data.gdpShare) {
      if (row.year === selectedYear) shareByYear.set(row.country_iso3, row.gdp_share_world_pct);
      if (row.year === selectedYear + 1) nextShareByYear.set(row.country_iso3, row.gdp_share_world_pct);
    }
    for (const row of data.countryYear) {
      if (row.year === selectedYear - 1) previousGdpByCountry.set(row.country_iso3, row.gdp_current_usd);
      if (row.year === selectedYear) nextPreviousGdpByCountry.set(row.country_iso3, row.gdp_current_usd);
    }

    return data.countryYear
      .filter((row) => row.year === selectedYear && Number.isFinite(row.gdp_current_usd) && row.gdp_current_usd > 0)
      .map((row) => {
        const nextRow = data.countryYear.find(
          (candidate) => candidate.country_iso3 === row.country_iso3 && candidate.year === selectedYear + 1,
        );
        const gdp = nextRow && Number.isFinite(nextRow.gdp_current_usd)
          ? row.gdp_current_usd + (nextRow.gdp_current_usd - row.gdp_current_usd) * fraction
          : row.gdp_current_usd;
        const currentShare = shareByYear.get(row.country_iso3);
        const nextShare = nextShareByYear.get(row.country_iso3);
        const share = currentShare === undefined
          ? null
          : nextShare === undefined
            ? currentShare
            : currentShare + (nextShare - currentShare) * fraction;
        const previousGdp = previousGdpByCountry.get(row.country_iso3) ?? null;
        const nextPreviousGdp = nextPreviousGdpByCountry.get(row.country_iso3);
        const interpolatedPrevious = previousGdp !== null && nextPreviousGdp !== undefined
          ? previousGdp + (nextPreviousGdp - previousGdp) * fraction
          : previousGdp;
        const changePct = interpolatedPrevious !== null && interpolatedPrevious > 0
          ? ((gdp / interpolatedPrevious) - 1) * 100
          : null;
        const info = countryInfo[row.country_iso3];
        return {
          code: row.country_iso3,
          name: info?.[language] ?? row.country_name,
          flag: info?.flag ?? "🌐",
          flagUrl: info ? `https://flagcdn.com/w40/${info.flagCode}.png` : "",
          gdp,
          previousGdp: interpolatedPrevious,
          changePct,
          share: share ?? null,
        };
      })
      .sort((a, b) => b.gdp - a.gdp);
  }, [data.countryYear, data.gdpShare, animationPosition, selectedYear, language]);

  const chartColors = theme === "dark"
    ? { axis: "#9aabc0", axisLine: "#28384e", splitLine: "#202f43", tooltipBg: "#172337", tooltipBorder: "#2b3d55", tooltipText: "#ffffff" }
    : { axis: "#64748b", axisLine: "#cbd5e1", splitLine: "#e6edf5", tooltipBg: "#ffffff", tooltipBorder: "#d5dfeb", tooltipText: "#172337" };

  const chartOption = useMemo(() => ({
    backgroundColor: "transparent",
    animation: true,
    animationDuration: 0,
    animationDurationUpdate: 70,
    animationEasingUpdate: "linear",
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: chartColors.tooltipBg,
      borderColor: chartColors.tooltipBorder,
      textStyle: { color: chartColors.tooltipText },
      formatter: (params: Array<{ name: string; value: number }>) => {
        const item = params[0];
        if (!item) return "";
        const country = ranking.find((row) => row.name === item.name);
        const share = country?.share !== null && country?.share !== undefined ? `${country.share.toFixed(1)}%` : "—";
        const change = country?.changePct === null || country?.changePct === undefined ? "—" : formatChange(country.changePct);
        return [
          `<strong>${country?.flag ?? ""} ${item.name}</strong>`,
          `GDP: $${(item.value).toFixed(2)} trillion`,
          `Change vs previous year: ${change}`,
          `World GDP share: ${share}`,
        ].join("<br/> ");
      },
    },
    grid: { left: 125, right: 65, top: 15, bottom: 30 },
    xAxis: {
      type: "value",
      name: "USD trillion",
      nameTextStyle: { color: chartColors.axis, fontSize: 10 },
      axisLabel: { color: chartColors.axis, fontSize: 10, formatter: (value: number) => `$${value}T` },
      axisLine: { lineStyle: { color: chartColors.axisLine } },
      splitLine: { lineStyle: { color: chartColors.splitLine } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: ranking.map((item) => item.name),
      axisLabel: {
        color: chartColors.axis,
        fontSize: 11,
        formatter: (name: string) => {
          const country = ranking.find((item) => item.name === name);
          return country ? `{flag_${country.code}| } {name|${name}}` : name;
        },
        rich: {
          ...Object.fromEntries(
            ranking.map((country) => [
              `flag_${country.code}`,
              {
                width: 24,
                height: 16,
                align: "center",
                backgroundColor: { image: country.flagUrl },
              },
            ]),
          ),
          name: { color: chartColors.axis, fontSize: 11, padding: [0, 0, 0, 3] },
        },
      },
      axisLine: { lineStyle: { color: chartColors.axisLine } },
      axisTick: { show: false },
    },
    series: [{
      name: t.chartTitle,
      type: "bar",
      data: ranking.map((item) => ({
        id: item.code,
        name: item.name,
        value: item.gdp / 1_000_000_000_000,
        itemStyle: { color: countryColors[item.code] ?? "#35c6b1", borderRadius: [0, 5, 5, 0] },
      })),
      barMaxWidth: 23,
      label: {
        show: true,
        position: "right",
        color: chartColors.axis,
        fontSize: 10,
        formatter: (params: { value: number }) => `$${params.value.toFixed(1)}T`,
      },
    }],
  }), [ranking, chartColors, t.chartTitle]);

  const stopAndSetYear = (year: number) => {
    setIsPlaying(false);
    setAnimationPosition(Math.max(earliestYear, Math.min(latestYear, year)));
  };

  const changeYear = (direction: -1 | 1) => {
    stopAndSetYear(selectedYear + direction);
  };

  const togglePlayback = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (animationPosition >= latestYear) setAnimationPosition(earliestYear);
    setIsPlaying(true);
  };

  return (
    <section className="panel table-panel">
      <div className="panel-header">
        <div>
          <div className="panel-kicker">{t.question}</div>
          <h2>{t.title}</h2>
          <p>{t.description}</p>
        </div>
        <div className="chart-controls">
          <label className="ranking-period-label" htmlFor="gdp-ranking-year">{t.year}</label>
          <select
            id="gdp-ranking-year"
            className="period-select"
            value={selectedYear}
            onChange={(event) => stopAndSetYear(Number(event.target.value))}
          >
            {[...availableYears].reverse().map((year) => <option key={year} value={year}>{year}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "auto minmax(120px, 1fr) auto", alignItems: "center", gap: 12, margin: "8px 0 18px" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="outline-button" type="button" onClick={() => changeYear(-1)} disabled={selectedYear <= earliestYear} aria-label={t.previous}>‹</button>
          <button className="outline-button" type="button" onClick={togglePlayback} aria-label={isPlaying ? t.pause : t.start}>
            {isPlaying ? "Ⅱ" : "▶"} {isPlaying ? t.pause : t.play}
          </button>
          <button className="outline-button" type="button" onClick={() => changeYear(1)} disabled={selectedYear >= latestYear} aria-label={t.next}>›</button>
        </div>

        <input
          type="range"
          min={earliestYear}
          max={latestYear}
          step={0.01}
          value={animationPosition}
          aria-label={t.year}
          onChange={(event) => {
            setIsPlaying(false);
            setAnimationPosition(Number(event.target.value));
          }}
          style={{ width: "100%", accentColor: "#35c6b1" }}
        />

        <label style={{ display: "flex", alignItems: "center", gap: 8, color: chartColors.axis, fontSize: 12, whiteSpace: "nowrap" }}>
          {t.speed}
          <select
            className="period-select"
            value={playbackSpeed}
            onChange={(event) => setPlaybackSpeed(Number(event.target.value) as 1000 | 2000)}
            aria-label={t.speed}
          >
            <option value={1000}>{t.oneSecond}</option>
            <option value={2000}>{t.twoSeconds}</option>
          </select>
        </label>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", color: chartColors.axis, fontSize: 11, marginTop: -10, marginBottom: 8 }}>
        <span>{earliestYear}</span>
        <strong style={{ color: "#35c6b1", fontSize: 18 }}>{selectedYear}</strong>
        <span>{latestYear}</span>
      </div>
      <div aria-hidden="true" style={{ height: 3, background: chartColors.splitLine, borderRadius: 4, overflow: "hidden", marginBottom: 8 }}>
        <div style={{ height: "100%", width: `${progress}%`, background: "#35c6b1", transition: "width 40ms linear" }} />
      </div>

      {ranking.length > 0 ? (
        <>
          <ReactECharts option={chartOption} style={{ height: Math.max(390, ranking.length * 31), width: "100%" }} lazyUpdate />
          <div className="table-scroll">
            <table className="performance-table">
              <thead>
                <tr>
                  <th>{t.rank}</th>
                  <th>{t.country}</th>
                  <th>{t.gdp}</th>
                  <th>{t.share}</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((item, index) => (
                  <tr key={item.code}>
                    <td className="rank-cell">{index + 1}</td>
                    <td>
                      <span className="table-country">
                        <span className="table-flag">{item.flag}</span>
                        <strong>{item.name}</strong>
                        <small>{item.code}</small>
                      </span>
                    </td>
                    <td className="numeric-cell">
                      <span className="gdp-amount">{formatGdp(item.gdp)}</span>
                      <span className={`gdp-change ${item.changePct === null ? "neutral-text" : item.changePct < 0 ? "negative-text" : "positive-text"}`}>
                        ({formatChange(item.changePct)})
                      </span>
                    </td>
                    <td className="numeric-cell">{item.share === null ? "—" : `${item.share.toFixed(1)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : <div className="empty-state">{t.noData}</div>}

      <div className="chart-footer">
        <span>{t.source}</span>
        <span>{selectedYear} · {ranking.length} countries</span>
      </div>
    </section>
  );
}
