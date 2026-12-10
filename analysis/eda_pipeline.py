"""Modular data preprocessing, feature engineering, and EDA pipeline for Scenario 1.

Implements Step 2 (Data Preprocessing & Cleaning) and Step 3 (Exploratory Data Analysis)
for the Player Injuries & Team Performance Intelligence dashboard using Pandas and NumPy.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

DEFAULT_DATA_PATH = (
    Path(__file__).resolve().parent.parent / "public" / "data" / "player_injuries_impact.csv"
)

PLAYER_NAME_FIXES: dict[str, str] = {
    "acob Ramsey": "Jacob Ramsey",
    "Harry winks": "Harry Winks",
    "Christiano Ronaldo": "Cristiano Ronaldo",
    "Donny Van De Beek": "Donny van de Beek",
    "Pierre Emile Hojberg": "Pierre-Emile Højbjerg",
    "Rodrigo Bentacur": "Rodrigo Bentancur",
    "Samman Ghoddos": "Saman Ghoddos",
    "Joel Pereria": "Joel Pereira",
    "Scott McToMinay": "Scott McTominay",
}

INJURY_TYPO_FIXES: dict[str, str] = {
    "ack injury": "Back injury",
    "unknown injur": "Unknown injury",
    "ill": "Illness",
    "hamstring injury, archilles tendon rupture and inner ligament injury": (
        "Hamstring, Achilles rupture & inner ligament injury"
    ),
}


@dataclass(frozen=True)
class EDAReport:
    """Structured container for cleaned dataframe and Step 3 EDA tables."""

    raw_rows: int
    cleaned_df: pd.DataFrame
    most_injured_players: pd.DataFrame
    club_injury_summary: pd.DataFrame
    player_rating_shifts: pd.DataFrame
    top5_impact_injuries: pd.DataFrame
    pre_post_pivot: pd.DataFrame
    recovery_stats: dict[str, float]
    player_phase_summary: pd.DataFrame
    monthly_injury_counts: pd.DataFrame


def _rename_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Standardize raw CSV column names into clean snake_case identifiers."""
    rename_map: dict[str, str] = {
        "Name": "player_name",
        "Team Name": "club",
        "Position": "position",
        "Age": "age",
        "Season": "season",
        "FIFA rating": "fifa_rating",
        "Injury": "injury_type",
        "Date of Injury": "injury_date_raw",
        "Date of return": "return_date_raw",
    }

    for slot in (1, 2, 3):
        rename_map[f"Match{slot}_before_injury_Result"] = f"pre_m{slot}_result"
        rename_map[f"Match{slot}_before_injury_Opposition"] = f"pre_m{slot}_opp"
        rename_map[f"Match{slot}_before_injury_GD"] = f"pre_m{slot}_gd"
        rename_map[f"Match{slot}_before_injury_Player_rating"] = f"pre_m{slot}_rating"

        rename_map[f"Match{slot}_missed_match_Result"] = f"missed_m{slot}_result"
        rename_map[f"Match{slot}_missed_match_Opposition"] = f"missed_m{slot}_opp"
        rename_map[f"Match{slot}_missed_match_GD"] = f"missed_m{slot}_gd"

        rename_map[f"Match{slot}_after_injury_Result"] = f"post_m{slot}_result"
        rename_map[f"Match{slot}_after_injury_Opposition"] = f"post_m{slot}_opp"
        rename_map[f"Match{slot}_after_injury_GD"] = f"post_m{slot}_gd"
        rename_map[f"Match{slot}_after_injury_Player_rating"] = f"post_m{slot}_rating"

    return df.rename(columns=rename_map)


def _clean_rating_series(series: pd.Series) -> pd.Series:
    """Extract numeric match ratings (0-10), stripping '(S)' sub tags and rejecting 0/malformed entries."""
    cleaned = (
        series.astype(str)
        .str.strip()
        .str.replace(r"\(S\)$", "", case=False, regex=True)
        .str.strip()
    )
    numeric = pd.to_numeric(cleaned, errors="coerce")
    return numeric.where((numeric > 0) & (numeric <= 10), np.nan)


def _clean_injury_label(raw: Any) -> str:
    """Normalize casing and known typos in injury labels."""
    if pd.isna(raw):
        return "Unspecified"
    text = str(raw).strip()
    if not text:
        return "Unspecified"
    lower = text.lower()
    if lower in INJURY_TYPO_FIXES:
        return INJURY_TYPO_FIXES[lower]
    return text[0].upper() + text[1:]


def load_and_clean_data(csv_path: Path | str = DEFAULT_DATA_PATH) -> pd.DataFrame:
    """Load CSV with Pandas, handle NaNs/typos, parse datetimes, and engineer analytical features."""
    raw_df = pd.read_csv(
        csv_path,
        na_values=["N.A.", "NA", "na", "NaN", "null", ""],
        keep_default_na=True,
    )
    df = _rename_columns(raw_df)

    # Clean categorical text fields and known typos
    df["player_name"] = (
        df["player_name"].astype(str).str.strip().replace(PLAYER_NAME_FIXES)
    )
    df["club"] = df["club"].astype(str).str.strip()
    df["position"] = df["position"].astype(str).str.strip().str.title()
    df["season"] = df["season"].astype(str).str.strip()
    df["injury_type"] = df["injury_type"].apply(_clean_injury_label)

    # Numeric conversions for age and FIFA rating
    df["age"] = pd.to_numeric(df["age"], errors="coerce")
    df["fifa_rating"] = pd.to_numeric(df["fifa_rating"], errors="coerce")

    # Convert injury start and return dates to datetime (handling missing spaces after commas, 'Present', and '0202')
    injury_str = (
        df["injury_date_raw"]
        .astype(str)
        .str.strip()
        .str.replace(r"\s*,\s*", ", ", regex=True)
    )
    df["injury_date"] = pd.to_datetime(injury_str, format="mixed", errors="coerce")

    is_ongoing = (
        df["return_date_raw"].astype(str).str.strip().str.lower().eq("present")
    )
    df["is_ongoing_return"] = is_ongoing

    return_str = (
        df["return_date_raw"]
        .astype(str)
        .str.strip()
        .str.replace(r"\s*,\s*", ", ", regex=True)
    )
    # Guard against four-digit year typos outside realistic 2015-2026 range (e.g. 'Mar 7, 0202')
    plausible_year = return_str.str.extract(r",\s*(\d{4})$")[0].astype(float)
    valid_return_str = return_str.where(
        (~is_ongoing) & plausible_year.between(2015, 2026), other=np.nan
    )
    df["return_date"] = pd.to_datetime(valid_return_str, format="mixed", errors="coerce")

    # Compute recovery duration in days (exclude negative spans where return < injury)
    raw_days = (df["return_date"] - df["injury_date"]).dt.days
    df["recovery_days"] = raw_days.where(raw_days >= 0, np.nan)
    df["injury_month"] = df["injury_date"].dt.month_name().str.slice(0, 3)

    # Clean match ratings and goal difference columns across pre, missed, and post phases
    pre_rating_cols = [f"pre_m{s}_rating" for s in (1, 2, 3)]
    post_rating_cols = [f"post_m{s}_rating" for s in (1, 2, 3)]
    pre_gd_cols = [f"pre_m{s}_gd" for s in (1, 2, 3)]
    missed_gd_cols = [f"missed_m{s}_gd" for s in (1, 2, 3)]
    post_gd_cols = [f"post_m{s}_gd" for s in (1, 2, 3)]

    for col in pre_rating_cols + post_rating_cols:
        df[col] = _clean_rating_series(df[col])

    for col in pre_gd_cols + missed_gd_cols + post_gd_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    # Feature engineering: player averages, rating delta, and team performance drop index
    df["avg_rating_before"] = df[pre_rating_cols].mean(axis=1, skipna=True)
    df["avg_rating_after"] = df[post_rating_cols].mean(axis=1, skipna=True)
    df["rating_change"] = df["avg_rating_after"] - df["avg_rating_before"]

    df["avg_gd_before"] = df[pre_gd_cols].mean(axis=1, skipna=True)
    df["avg_gd_missed"] = df[missed_gd_cols].mean(axis=1, skipna=True)
    df["avg_gd_after"] = df[post_gd_cols].mean(axis=1, skipna=True)
    df["performance_drop_index"] = df["avg_gd_before"] - df["avg_gd_missed"]

    # Absence match outcome counts (win / draw / lose)
    missed_res_cols = [f"missed_m{s}_result" for s in (1, 2, 3)]
    res_df = df[missed_res_cols].apply(lambda s: s.astype(str).str.strip().str.lower())
    df["missed_wins"] = (res_df == "win").sum(axis=1)
    df["missed_draws"] = (res_df == "draw").sum(axis=1)
    df["missed_losses"] = (res_df == "lose").sum(axis=1)

    # Flag exact duplicate injury spells
    df["is_duplicate"] = df.duplicated(
        subset=["player_name", "club", "injury_type", "injury_date_raw", "return_date_raw"],
        keep="first",
    )

    return df


def run_eda(csv_path: Path | str = DEFAULT_DATA_PATH) -> EDAReport:
    """Execute Step 3 Exploratory Data Analysis using Pandas groupby, agg, pivot_table, and NumPy."""
    df = load_and_clean_data(csv_path)

    # 1. Groupby + agg: Players with the most injury spells
    most_injured_players = (
        df.groupby("player_name", as_index=False)
        .agg(
            club=("club", "first"),
            position=("position", "first"),
            injury_spells=("injury_type", "count"),
            avg_recovery_days=("recovery_days", "mean"),
            avg_rating_before=("avg_rating_before", "mean"),
            avg_rating_after=("avg_rating_after", "mean"),
            avg_rating_change=("rating_change", "mean"),
        )
        .sort_values(["injury_spells", "avg_recovery_days"], ascending=[False, False])
        .reset_index(drop=True)
    )

    # 2. Groupby + agg: Clubs with frequent injury cases & team impact
    club_injury_summary = (
        df.groupby("club", as_index=False)
        .agg(
            total_injuries=("injury_type", "count"),
            unique_players=("player_name", "nunique"),
            avg_recovery_days=("recovery_days", "mean"),
            avg_gd_before=("avg_gd_before", "mean"),
            avg_gd_missed=("avg_gd_missed", "mean"),
            avg_perf_drop=("performance_drop_index", "mean"),
            missed_wins=("missed_wins", "sum"),
            missed_draws=("missed_draws", "sum"),
            missed_losses=("missed_losses", "sum"),
        )
        .sort_values("total_injuries", ascending=False)
        .reset_index(drop=True)
    )

    # 3. Players showing major improvement or decline after injury (paired ratings)
    paired = df.dropna(subset=["rating_change"]).copy()
    player_rating_shifts = (
        paired.groupby(["player_name", "club", "injury_type", "season"], as_index=False)
        .agg(
            avg_rating_before=("avg_rating_before", "mean"),
            avg_rating_after=("avg_rating_after", "mean"),
            rating_change=("rating_change", "mean"),
            recovery_days=("recovery_days", "mean"),
        )
        .sort_values("rating_change", ascending=False)
        .reset_index(drop=True)
    )

    # 4. Top 5 injuries with highest impact on team performance (GD Drop Index)
    top5_impact_injuries = (
        df.dropna(subset=["performance_drop_index"])
        .groupby("injury_type", as_index=False)
        .agg(
            spells=("player_name", "count"),
            avg_perf_drop=("performance_drop_index", "mean"),
            avg_gd_before=("avg_gd_before", "mean"),
            avg_gd_missed=("avg_gd_missed", "mean"),
            avg_recovery_days=("recovery_days", "mean"),
        )
        .sort_values(["avg_perf_drop", "spells"], ascending=[False, False])
        .head(5)
        .reset_index(drop=True)
    )

    # 5. Pivot table comparing pre- and post-injury performance across clubs and seasons
    pre_post_pivot = pd.pivot_table(
        df,
        index="club",
        columns="season",
        values=["avg_rating_before", "avg_rating_after", "performance_drop_index"],
        aggfunc="mean",
    ).round(2)

    # 6. Group by Player Name to calculate summary stats across injury phases (before, during, after)
    player_phase_summary = (
        df.groupby("player_name", as_index=False)
        .agg(
            spells=("injury_type", "count"),
            avg_gd_before=("avg_gd_before", "mean"),
            avg_gd_during_absence=("avg_gd_missed", "mean"),
            avg_gd_after=("avg_gd_after", "mean"),
            avg_rating_before=("avg_rating_before", "mean"),
            avg_rating_after=("avg_rating_after", "mean"),
        )
        .round(2)
    )

    # 7. Statistical summaries (NumPy) for recovery duration trends across players
    valid_rec = df["recovery_days"].dropna().to_numpy(dtype=float)
    recovery_stats = {
        "valid_spells": float(len(valid_rec)),
        "mean_days": float(np.mean(valid_rec)) if len(valid_rec) else float("nan"),
        "median_days": float(np.median(valid_rec)) if len(valid_rec) else float("nan"),
        "std_days": float(np.std(valid_rec, ddof=1)) if len(valid_rec) > 1 else float("nan"),
        "q25_days": float(np.percentile(valid_rec, 25)) if len(valid_rec) else float("nan"),
        "q75_days": float(np.percentile(valid_rec, 75)) if len(valid_rec) else float("nan"),
        "max_days": float(np.max(valid_rec)) if len(valid_rec) else float("nan"),
    }

    # 8. Monthly injury onset clusters ordered Jan -> Dec
    month_order = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ]
    monthly_injury_counts = (
        df.groupby("injury_month", as_index=False)
        .agg(
            spells=("injury_type", "count"),
            avg_recovery_days=("recovery_days", "mean"),
        )
    )
    monthly_injury_counts["injury_month"] = pd.Categorical(
        monthly_injury_counts["injury_month"], categories=month_order, ordered=True
    )
    monthly_injury_counts = (
        monthly_injury_counts.sort_values("injury_month")
        .reset_index(drop=True)
    )

    return EDAReport(
        raw_rows=len(df),
        cleaned_df=df,
        most_injured_players=most_injured_players,
        club_injury_summary=club_injury_summary,
        player_rating_shifts=player_rating_shifts,
        top5_impact_injuries=top5_impact_injuries,
        pre_post_pivot=pre_post_pivot,
        recovery_stats=recovery_stats,
        player_phase_summary=player_phase_summary,
        monthly_injury_counts=monthly_injury_counts,
    )


if __name__ == "__main__":
    report = run_eda()
    print(f"Total rows cleaned: {report.raw_rows}")
    print("Recovery Stats:", {k: round(v, 2) for k, v in report.recovery_stats.items()})
    print("\nTop 5 Most Injured Players:")
    print(report.most_injured_players.head(5).to_string(index=False))
    print("\nClub Injury Summary:")
    print(report.club_injury_summary.to_string(index=False))
    print("\nTop 5 Highest-Impact Injuries (GD Drop Index):")
    print(report.top5_impact_injuries.to_string(index=False))
