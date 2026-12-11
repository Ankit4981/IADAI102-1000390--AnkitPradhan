<p align="center">
  <img src="docs/banner.svg" alt="TOUCHLINE by FootLens Analytics. See Beyond The Score." width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-0B1F3A?logo=python&logoColor=C6F432" alt="Python">
  <img src="https://img.shields.io/badge/Streamlit-0B1F3A?logo=streamlit&logoColor=C6F432" alt="Streamlit">
  <img src="https://img.shields.io/badge/pandas-0B1F3A?logo=pandas&logoColor=C6F432" alt="pandas">
  <img src="https://img.shields.io/badge/NumPy-0B1F3A?logo=numpy&logoColor=C6F432" alt="NumPy">
  <img src="https://img.shields.io/badge/React-0B1F3A?logo=react&logoColor=C6F432" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-0B1F3A?logo=typescript&logoColor=C6F432" alt="TypeScript">
  <img src="https://img.shields.io/badge/status-live-C6F432" alt="Status: live">
  <img src="https://img.shields.io/badge/SA--1-60%20marks-C6F432" alt="SA-1, 60 marks">
</p>

**TOUCHLINE** is an interactive dashboard made for **FootLens Analytics**. It studies football player injuries, recovery time, match performance and the effect on clubs. It helps coaches, medical staff and analysts see how player availability is linked to team results.

<p align="center">
  <img src="docs/stats.svg" alt="656 injury spells, 222 players, 8 clubs, 5 seasons, 46.5 average days out" width="100%">
</p>

**Live app:** [touchlinefootlensanalytics.streamlit.app](https://touchlinefootlensanalytics.streamlit.app/) · **Repository:** [github.com/Ankit4981/IADAI202-1000390--AnkitPradhan](https://github.com/Ankit4981/IADAI202-1000390--AnkitPradhan)

## Contents

- [Objectives](#objectives)
- [Key features](#key-features)
- [Dashboard preview](#dashboard-preview)
- [Dataset](#dataset)
- [Key findings](#key-findings)
- [Method](#method)
- [Technology](#technology)
- [Project structure](#project-structure)
- [Installation](#installation)
- [Deployment](#deployment)
- [Future improvements](#future-improvements)
- [Credits](#credits)

## Objectives

- Find patterns in football injuries.
- See which clubs and players have many injuries.
- Compare player ratings before and after injury.
- Study team performance when a player is absent.
- Understand how long recovery takes.
- Find strong comebacks.

<p align="center"><img src="docs/divider.svg" alt="" width="100%"></p>

## Key features

| Area | What you can see |
|---|---|
| Injury intelligence | Club × month heatmap of injury frequency |
| Team performance | Top 10 injuries by performance drop, and age vs. performance drop |
| Player performance | Rating timeline, player card, traits radar, tactical pitch and match details |
| Recovery and comebacks | Ranked comeback leaderboard |
| Filters and data | Global filters, searchable data explorer, CSV upload and anomaly log |
| Reports | PDF and CSV export |
| Python analysis view | pandas and NumPy summaries with the research questions |
| Themes | Dark and light mode |

## Dashboard preview

Try the [live app](https://touchlinefootlensanalytics.streamlit.app/) or look at each page below.

### 1. Overview

<p align="center">
  <img src="docs/screenshots/01-overview.png" alt="TOUCHLINE Overview page" width="100%">
</p>

### 2. Injury Analysis

<p align="center">
  <img src="docs/screenshots/02-injury-analysis.png" alt="TOUCHLINE Injury Analysis page" width="100%">
</p>

### 3. Team Performance

<p align="center">
  <img src="docs/screenshots/03-team-performance.png" alt="TOUCHLINE Team Performance page" width="100%">
</p>

### 4. Player Performance

<p align="center">
  <img src="docs/screenshots/04-player-performance.png" alt="TOUCHLINE Player Performance page" width="100%">
</p>

### 5. Recovery and Comebacks

<p align="center">
  <img src="docs/screenshots/05-recovery-comebacks.png" alt="TOUCHLINE Recovery and Comebacks page" width="100%">
</p>

### 6. Data Explorer

<p align="center">
  <img src="docs/screenshots/06-data-explorer.png" alt="TOUCHLINE Data Explorer page" width="100%">
</p>

### 7. Reports and Exports

<p align="center">
  <img src="docs/screenshots/07-reports-exports.png" alt="TOUCHLINE Reports and Exports page" width="100%">
</p>

<p align="center"><img src="docs/divider.svg" alt="" width="100%"></p>

## Dataset

File: `public/data/player_injuries_impact.csv`

| Item | Value |
|---|---|
| Injury spells | 656 |
| Players | 222 |
| Clubs | 8 Premier League clubs |
| Seasons | 2019/20 to 2023/24 |
| Match samples | Up to 3 each: before injury, during absence, after return |
| Other fields | FIFA rating, match ratings, results, injury and return dates |

**Clubs in the dataset:**

<p align="center">
  <img src="docs/logos/arsenal.svg" alt="Arsenal" width="90">
  <img src="docs/logos/aston-villa.svg" alt="Aston Villa" width="90">
  <img src="docs/logos/brentford.svg" alt="Brentford" width="90">
  <img src="docs/logos/burnley.svg" alt="Burnley" width="90">
  <img src="docs/logos/everton.svg" alt="Everton" width="90">
  <img src="docs/logos/man-united.svg" alt="Manchester United" width="90">
  <img src="docs/logos/newcastle.svg" alt="Newcastle" width="90">
  <img src="docs/logos/tottenham.svg" alt="Tottenham" width="90">
</p>

| Club | Injury spells | Avg days out | Wins | Draws | Losses |
|---|---:|---:|---:|---:|---:|
| Arsenal | 84 | 44.9 | 91 | 41 | 51 |
| Aston Villa | 61 | 44.3 | 61 | 33 | 54 |
| Brentford | 34 | 90.8 | 18 | 24 | 47 |
| Burnley | 71 | 50.8 | 40 | 36 | 89 |
| Everton | 103 | 48.3 | 76 | 56 | 100 |
| Manchester United | 101 | 37.3 | 117 | 59 | 58 |
| Newcastle | 120 | 45.3 | 101 | 85 | 96 |
| Tottenham | 82 | 38.8 | 79 | 41 | 55 |

_Wins, draws and losses are the matches played while a player was absent (up to 3 per injury). The badges are original club-colour designs, not official crests._

### Cleaning steps

1. **Missing values:** `N.A.`, `NA`, empty text and invalid ratings are treated as missing. No values are invented.
2. **Dates:** injury and return dates are converted to date format. `Present` means the injury is ongoing.
3. **Invalid dates:** impossible or reversed dates are excluded from recovery time.
4. **Names:** known spelling errors are fixed, and substitute tags are removed while keeping a substitute flag.
5. **Duplicates:** exact duplicate injury spells are detected.
6. **New columns:** averages, rating change, performance drop, recovery days and injury month are calculated.

<p align="center"><img src="docs/divider.svg" alt="" width="100%"></p>

## Key findings

### Biggest performance drops

| Injury type | Goal difference drop | Cases |
|---|---:|---:|
| Quarantine | +4.17 | 2 |
| Ligament injury | +3.33 | 1 |

A positive value means the team did worse while the player was absent. These types have only 1 or 2 cases, so they show what happened in a few matches, not a general rule.

### Club results during player absence

See the club table in the [Dataset](#dataset) section. Burnley (40 wins, 89 losses) and Brentford (18 wins, 47 losses) fared worst. Manchester United (117 wins, 58 losses) fared best.

### Player comebacks and dips

| Player | Club | Before | After | Change |
|---|---|---:|---:|---:|
| Moise Kean | Everton | 5.40 | 7.80 | +2.40 |
| Richarlison | Tottenham | 6.40 | 8.37 | +1.97 |
| Jacob Ramsey | Aston Villa | 7.30 | 5.20 | -2.10 |

### Injury clusters

- **By month:** December (95), January (74) and November (70) have the most injury spells.
- **By club:** Newcastle (120), Everton (103) and Manchester United (101) have the most.
- **Longest average absence:** Brentford, 90.8 days.

### Recovery duration (650 valid spells)

| Mean | Median | Middle 50% | Standard deviation | Longest |
|---:|---:|---:|---:|---:|
| 46.54 days | 25.5 days | 13 to 53 days | 64.45 days | 682 days |

> **Note:** these findings show links in the data. They do not prove that an injury caused a result. Groups with only a few cases should be read carefully.

<p align="center"><img src="docs/divider.svg" alt="" width="100%"></p>

## Method

```mermaid
flowchart LR
    A[CSV: 656 injury spells] --> B[Clean<br/>dates, N.A., ratings]
    B --> C[New columns<br/>rating change, drop index, recovery days]
    C --> D[Charts and tables]
    D --> E[Streamlit app]
    D --> F[PDF and CSV export]
```

| Metric | Definition |
|---|---|
| `avg_rating_before` / `avg_rating_after` | Average player rating in sampled matches before injury or after return |
| `rating_change` | `avg_rating_after - avg_rating_before` |
| `avg_gd_before` / `avg_gd_missed` / `avg_gd_after` | Average team goal difference before, during and after the injury |
| `performance_drop_index` | `avg_gd_before - avg_gd_missed` |
| `recovery_days` | Days from injury date to return date |

Injuries are grouped by type, club, player and month. The results are shown in charts and tables. Python processing is in `analysis/eda_pipeline.py`, and the web app processing is in `src/utils/dataProcessor.ts`.

<p align="center"><img src="docs/divider.svg" alt="" width="100%"></p>

## Technology

| Layer | Tools |
|---|---|
| Data analysis | Python, pandas, NumPy |
| Interface | React, TypeScript, Vite |
| App hosting | Streamlit, Streamlit Community Cloud |
| Version control | GitHub |

## Project structure

```text
├── analysis/
│   └── eda_pipeline.py          # Cleaning and analysis in Python
├── docs/
│   ├── banner.svg               # Animated README banner
│   ├── stats.svg, divider.svg   # README graphics
│   ├── logos/                   # Club badges
│   └── screenshots/             # Dashboard screenshots
├── public/data/
│   └── player_injuries_impact.csv
├── src/
│   ├── components/              # Layout, UI and charts
│   ├── pages/                   # Dashboard pages
│   ├── types/                   # TypeScript types
│   └── utils/                   # Data processing, analytics, export
├── dist/                        # Built web app used by Streamlit
├── app.py                       # Streamlit entry point
├── requirements.txt
└── package.json
```

## Installation

You need Git and Python. Node.js is needed only if you change files in `src/`.

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd <repository-folder>

# 2. Create a virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Run the app
streamlit run app.py
```

To run only the Python analysis:

```bash
python analysis/eda_pipeline.py
```

After changing files in `src/`, build the web app again:

```bash
npm install
npm run build
```

## Deployment

1. Push the project to GitHub, including the `dist/` folder.
2. Open [Streamlit Community Cloud](https://share.streamlit.io/).
3. Choose your repository and branch.
4. Set the main file path to `app.py`.
5. Click **Deploy**. Python packages are installed from `requirements.txt`.
6. Add the live link at the top of this README.

## Future improvements

These are ideas and are **not** part of the app now.

- Advanced player availability modelling
- Injury risk prediction
- More interactive football pitch views
- Deeper club comparison
- AI-based performance insights

## About club badges

The badges in `docs/logos/` are original designs that use each club's colours and a three-letter code. Official crests are trademarks of the clubs, so they are not included. To use real crests, replace the files in `docs/logos/` with your own images (keep the same file names) and check the licence of each source first.

## Credits

| | |
|---|---|
| **Project** | TOUCHLINE, for FootLens Analytics |
| **Course** | Mathematics for AI-II (CRS: Artificial Intelligence) |
| **Assessment** | Summative Assessment 1, Scenario 1 |
| **Student** | Ankit Pradhan |
| **Registration number** | 1000390 |
| **Institution** | Viraj International School |
