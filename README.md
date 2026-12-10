# TOUCHLINE — Player Injuries & Team Performance Intelligence

**CRS:** Artificial Intelligence · **Course:** Mathematics for AI-II  
**Assignment:** Developing User-Centered Dashboards to Solve Real-World Problems (**Scenario 1: Player Injuries and Team Performance Dashboard**)

---

## Live App & Links

- **Live Streamlit Cloud App:** `<Paste your deployed Streamlit Cloud URL here>`
- **GitHub Repository:** `<Paste your GitHub repository URL here>`

> **Screenshots:** Add screenshots of your deployed Streamlit app (`Overview`, `Injury Analysis`, `Player Showcase`, `Recovery & Comebacks`) inside a `docs/screenshots/` folder and link them below before final submission.

---

## 1. Project Overview & Domain Context

**TOUCHLINE** is an interactive sports analytics dashboard built for **FootLens Analytics** (Scenario 1) to help technical directors, medical staff, and coaches evaluate how player injuries affect individual match form and overall club performance across five Premier League seasons (`2019/20`–`2023/24`).

The dataset (`public/data/player_injuries_impact.csv`) tracks **656 injury spells** across **224 players** and **8 Premier League clubs** (`Newcastle`, `Everton`, `Man United`, `Arsenal`, `Tottenham`, `Burnley`, `Aston Villa`, `Brentford`), recording injury onset/return dates, FIFA baseline ratings, and up to 3 sampled matches **before injury**, **missed during absence**, and **after return**.

### External Domain Context
- **Fixture Congestion & Soft-Tissue Risk:** According to the UEFA Elite Club Injury Study (*Ekstrand et al., British Journal of Sports Medicine*), muscle and ligament injury rates climb sharply during high-density winter match schedules—a pattern mirrored in this dataset's December–January peak.
- **Return-to-Play Form Dip:** Sports medicine literature notes that players returning from extended layoffs (>30 days) frequently experience short-term match-sharpness dips before regaining baseline output, making pre- vs. post-return rating comparisons essential for squad rotation planning.

---

## 2. Research Questions & Key Findings

1. **Which injuries led to the biggest team performance drop?**
   - Using `performance_drop_index = avg_gd_before - avg_gd_missed`, high-shock absences such as *Quarantine* (`+4.17` GD drop) and *Ligament injury* (`+3.33`), alongside frequent *Knee* and *Hamstring* spells, correspond to notable goal-difference declines when key starters sit out.
2. **What was the team's win/loss record during player absence?**
   - Squads with thinner rotation depth suffered steep absence records—for example, **Burnley** (`40W–36D–89L`, `+0.53` avg GD drop) and **Brentford** (`18W–24D–47L`, `+0.62` avg GD drop)—whereas deeper squads like **Arsenal** (`91W–41D–51L`) and **Tottenham** (`79W–41D–55L`) absorbed absences better.
3. **How did individual players perform after recovery?**
   - Paired pre- vs. post-return match ratings highlight major comebacks such as **Moise Kean** (`Everton`, `+2.40`: `5.40 → 7.80`) and **Richarlison** (`Tottenham`, `+1.97`: `6.40 → 8.37`), contrasted against post-return dips such as **Jacob Ramsey** (`Aston Villa`, `-2.10`: `7.30 → 5.20`) and **Harry Maguire** (`Man United`, `-1.73`).
4. **Are there specific months or clubs with frequent injury clusters?**
   - Injury onset clusters strongly around winter fixture congestion: **December (95 spells)**, **January (74)**, and **November (70)** record the highest monthly counts, with **Newcastle (120)**, **Everton (103)**, and **Man United (101)** logging the highest club totals.
5. **Which clubs suffer most due to injuries?**
   - **Newcastle** suffered the highest total volume (`120` spells across `33` players), while **Brentford** experienced both the longest average layoff (`90.8` days) and steepest average team GD drop (`+0.62`).
6. **What is the overall recovery duration distribution across players?**
   - Across **650** valid dated spells (excluding 3 ongoing `"Present"` absences and 3 invalid/reversed return dates), layoff duration is heavily right-skewed: **mean `46.54` days**, **median `25.5` days**, **IQR `13.0–53.0` days**, **std dev `64.45` days**, **max `682` days**.

---

## 3. Data Preprocessing, Cleaning & Feature Engineering

Implemented both in Python (**`analysis/eda_pipeline.py`** using `pandas` and `numpy`) and in the frontend TypeScript processor (**`src/utils/dataProcessor.ts`**):

- **Missing Value Handling (`NaNs`):** Normalizes `N.A.`, `NA`, empty strings, and invalid/zero match ratings (`0`, malformed `'5..8'`) to `NaN`/`null` without fabricating values.
- **Datetime Parsing & Guardrails:** Converts `Date of Injury` and `Date of return` (handling inconsistent spacing such as `"Oct 20,2019"` and full month names) to `datetime`; flags `"Present"` as ongoing absences, and excludes implausible/reversed dates (e.g., `"Mar 7, 0202"` on `Matty Cash`, negative spans on `Tanguy Ndombele` and `Matej Vydra`).
- **Label Normalization & Deduplication:** Fixes known player/injury typos (`acob Ramsey` → `Jacob Ramsey`, `Scott McToMinay` → `Scott McTominay`, `ack injury` → `Back injury`), strips `(S)` substitute tags while preserving sub flags, and detects exact duplicate spells (`Fabian Schär` concussion row).
- **Column Renaming & Feature Engineering:** Renames raw columns to clean snake_case (`player_name`, `club`, `fifa_rating`, `injury_type`, `injury_date`, `return_date`) and engineers:
  - `avg_rating_before`, `avg_rating_after`, `rating_change`
  - `avg_gd_before`, `avg_gd_missed`, `avg_gd_after`
  - `performance_drop_index` (`avg_gd_before - avg_gd_missed`)
  - `recovery_days`, `injury_month`, `missed_wins` / `missed_draws` / `missed_losses`

---

## 4. Interactive Visualizations & Features

### Compulsory Assignment Visuals (`Assignment Viz 1–5`)
1. **Top 10 Injuries with Highest Team Performance Drop** (Bar Chart — `Team Performance`)
2. **Player Performance Timeline Before & After Injury** (Line Chart — `Player Performance`)
3. **Club × Month Injury Frequency Heatmap** (Heatmap — `Injury Analysis`)
4. **Player Age vs. Performance Drop Index** (Scatter Plot — `Team Performance`)
5. **Comeback Leaderboard Table** (Ranked Rebound Table — `Recovery & Comebacks`)

### Additional Intelligence Features
- **Player Showcase Bento (`Player Performance`):** Hero player card, 6-axis **Player Traits Percentile Radar** (*All Players* vs. *Same Position*), **Form & Rating Trajectory** with club transition markers, and an **Interactive Tactical Pitch & Match Context Inspector**.
- **Python EDA & Research Brief View (`app.py`):** Toggleable Streamlit view displaying live `pandas` `groupby().agg()`, `.pivot_table()`, and `numpy` statistical summaries alongside the 6 research questions.
- **Data Explorer & Reports:** Searchable row-level ledger, transparent anomaly log (including Result vs. GD conflict flagging), dark/light theme switcher, CSV upload, and **PDF / CSV exports**.

---

## 5. Folder Structure

```text
├── analysis/
│   └── eda_pipeline.py          # Pandas & NumPy preprocessing, groupby/agg, pivot_table, EDA
├── public/
│   └── data/
│       └── player_injuries_impact.csv
├── src/
│   ├── components/
│   │   ├── Layout.tsx           # Sidebar, sticky header, global filters, tab/scroll transitions
│   │   ├── UI.tsx               # Cards with IntersectionObserver scroll reveal, KPIs, tooltips
│   │   └── visualizations/      # PlayerShowcase + 5 compulsory assignment visualizations
│   ├── pages/                   # Overview, Injury, Team, Player, Comebacks, Explorer, Exports
│   ├── types/injury.ts          # TypeScript interfaces
│   └── utils/                   # dataProcessor.ts, analytics.ts, exportUtils.ts
├── dist/                        # Prebuilt frontend bundle served by Streamlit
├── app.py                       # Streamlit entrypoint (Interactive Dashboard + Python EDA view)
├── requirements.txt             # Python dependencies (streamlit, pandas, numpy)
└── package.json                 # Vite + React + TypeScript dependencies
```

---

## 6. Local Setup & Streamlit Cloud Deployment

### Run Locally
```powershell
# 1. Install Python dependencies
pip install -r requirements.txt

# 2. (Optional) Run standalone Python EDA summary
python analysis/eda_pipeline.py

# 3. Launch the Streamlit dashboard
streamlit run app.py
```

*(If you modify any files in `src/`, run `npm install` and `npm run build` to refresh `dist/` before launching `streamlit run app.py`.)*

### Deploy to Streamlit Community Cloud
1. Push this repository (including `app.py`, `requirements.txt`, `analysis/`, `public/data/`, and the prebuilt `dist/` folder) to GitHub.
2. Open [Streamlit Community Cloud](https://share.streamlit.io/), click **Deploy an app**, select your repository and branch, and set **Main file path** to `app.py`.
3. Click **Deploy** and copy the live URL back into the top of this `README.md` and your PDF submission document.
