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
  <img src="https://img.shields.io/badge/status-in%20development-C6F432" alt="Status: in development">
</p>

**TOUCHLINE** is an interactive dashboard made for **FootLens Analytics**. It studies football player injuries, recovery time, match performance and the effect on clubs. It helps coaches, medical staff and analysts see how player availability is linked to team results.

**Live app:** `<add your Streamlit link>` · **Repository:** `<add your GitHub link>`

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

| Overview | Injury Analytics |
|:---:|:---:|
| _Screenshot coming soon_ | _Screenshot coming soon_ |
| **Team Performance** | **Player Performance** |
| _Screenshot coming soon_ | _Screenshot coming soon_ |
| **Recovery Analysis** | |
| _Screenshot coming soon_ | |

## Dataset

File: `public/data/player_injuries_impact.csv`

| Item | Value |
|---|---|
| Injury spells | 656 |
| Players | 224 |
| Clubs | 8 Premier League clubs |
| Seasons | 2019/20 to 2023/24 |
| Match samples | Up to 3 each: before injury, during absence, after return |
| Other fields | FIFA rating, match ratings, results, injury and return dates |

**Clubs:** Arsenal, Aston Villa, Brentford, Burnley, Everton, Manchester United, Newcastle, Tottenham.

### Cleaning steps

1. **Missing values:** `N.A.`, `NA`, empty text and invalid ratings are treated as missing. No values are invented.
2. **Dates:** injury and return dates are converted to date format. `Present` means the injury is ongoing.
3. **Invalid dates:** impossible or reversed dates are excluded from recovery time.
4. **Names:** known spelling errors are fixed, and substitute tags are removed while keeping a substitute flag.
5. **Duplicates:** exact duplicate injury spells are detected.
6. **New columns:** averages, rating change, performance drop, recovery days and injury month are calculated.

## Key findings

### Biggest performance drops

| Injury type | Goal difference drop |
|---|---|
| Quarantine | +4.17 |
| Ligament injury | +3.33 |

A positive value means the team did worse while the player was absent.

### Club results during player absence

| Club | Wins | Draws | Losses |
|---|---:|---:|---:|
| Arsenal | 91 | 41 | 51 |
| Tottenham | 79 | 41 | 55 |
| Burnley | 40 | 36 | 89 |
| Brentford | 18 | 24 | 47 |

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

## Method

| Metric | Definition |
|---|---|
| `avg_rating_before` / `avg_rating_after` | Average player rating in sampled matches before injury or after return |
| `rating_change` | `avg_rating_after - avg_rating_before` |
| `avg_gd_before` / `avg_gd_missed` / `avg_gd_after` | Average team goal difference before, during and after the injury |
| `performance_drop_index` | `avg_gd_before - avg_gd_missed` |
| `recovery_days` | Days from injury date to return date |

Injuries are grouped by type, club, player and month. The results are shown in charts and tables. Python processing is in `analysis/eda_pipeline.py`, and the web app processing is in `src/utils/dataProcessor.ts`.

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
│   └── banner.svg               # README banner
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

## Credits

| | |
|---|---|
| **Project** | TOUCHLINE, for FootLens Analytics |
| **Course** | Mathematics for AI-II (CRS: Artificial Intelligence) |
| **Assessment** | Summative Assessment 1, Scenario 1 |
| **Student** | Ankit |
| **Registration number** | `<add number>` |
| **Institution** | Viraj International School |