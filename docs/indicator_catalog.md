# Global Economic Observatory
## Indicator Catalog

### Project Scope
- Historical period: 1995–2025
- Country coverage: 15 countries
- Primary data source: World Bank
- Dataset: World Development Indicators (WDI)
- Data frequency: Annual
- Analysis type: Historical and comparative economic analysis
- Forecasting: Not included

---

## 1. GDP, current US$

- **Code:** `NY.GDP.MKTP.CD`
- **Unit:** Current US$
- **Frequency:** Annual
- **Source:** World Bank — WDI

**Definition:** Gross domestic product expressed in current US dollars, without adjustment for inflation.

**Analytical purpose:**
Compare the nominal economic size of countries and their positions in the global economy.

**Used for:**
- GDP ranking
- Share of world GDP
- Comparison of nominal economic size

**Methodological note:** Changes over time reflect real output, price changes and exchange-rate movements.

---

## 2. GDP growth

- **Code:** `NY.GDP.MKTP.KD.ZG`
- **Unit:** Annual %
- **Frequency:** Annual
- **Source:** World Bank — WDI

**Definition:** Annual percentage growth rate of GDP at constant prices.

**Analytical purpose:**
Analyze real economic growth and identify periods of expansion and contraction.

**Used for:**
- Annual GDP growth comparison
- Economic growth trends
- Identification of economic crises and recoveries

---

## 3. GDP, constant 2015 US$

- **Code:** `NY.GDP.MKTP.KD`
- **Unit:** Constant 2015 US$
- **Frequency:** Annual
- **Source:** World Bank — WDI

**Definition:** Gross domestic product expressed in constant 2015 US dollars, adjusted for price changes.

**Analytical purpose:**
Compare long-term real GDP dynamics without the direct effect of inflation.

**Used for:**
- Long-term GDP trends
- Real GDP index (1995 = 100)
- Comparison of cumulative economic growth

---

## 4. GDP per capita, PPP

- **Code:** `NY.GDP.PCAP.PP.KD`
- **Unit:** Constant 2021 international $
- **Frequency:** Annual
- **Source:** World Bank — WDI

**Definition:** GDP per person adjusted for differences in purchasing power between countries.

**Analytical purpose:**
Compare economic output per person across countries while accounting for differences in price levels.

**Used for:**
- GDP per capita comparison
- Long-term economic development analysis

**Methodological note:** GDP per capita is not equivalent to average salary, household income or a direct measure of income distribution.

---

## 5. Population, total

- **Code:** `SP.POP.TOTL`
- **Unit:** Persons
- **Frequency:** Annual
- **Source:** World Bank — WDI

**Definition:** Total population of a country.

**Analytical purpose:**
Provide demographic context for economic comparisons.

**Used for:**
- Population trends
- GDP per capita context
- Demographic comparison

---

## Additional Geographic Aggregate

- **Name:** World
- **Code:** `WLD`
- **Purpose:** Reference aggregate for calculating each country's share of global GDP.

**Calculation:**

Country GDP share (%) = Country GDP / World GDP × 100

---

## Data Quality Principles

1. Do not artificially fill missing observations.
2. Preserve original source values.
3. Record the year of observation.
4. Record the date of data download.
5. Distinguish missing values from zero values.
6. Preserve source and indicator metadata.
7. Document methodological changes and data revisions.

