from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components

from analysis.eda_pipeline import EDAReport, run_eda

st.set_page_config(
    page_title="TOUCHLINE — Player Injuries & Team Performance Intelligence",
    page_icon="⚽",
    layout="wide",
    initial_sidebar_state="collapsed",
)

DIST_DIR = Path(__file__).resolve().parent / "dist"
DATA_PATH = Path(__file__).resolve().parent / "public" / "data" / "player_injuries_impact.csv"


@st.cache_data(show_spinner=False)
def get_cached_eda() -> EDAReport:
    """Run and cache the Pandas/NumPy preprocessing and EDA pipeline."""
    return run_eda(DATA_PATH)


# Subtle top bar CSS for mode switching without disturbing full-bleed dashboard mode
st.markdown(
    """
    <style>
      #MainMenu,
      footer,
      header[data-testid="stHeader"],
      div[data-testid="stToolbar"],
      div[data-testid="stDecoration"],
      div[data-testid="stStatusWidget"] {
        display: none !important;
      }

      section[data-testid="stMain"],
      .stMainBlockContainer,
      div[data-testid="stMainBlockContainer"],
      div.block-container {
        padding-top: 0.35rem !important;
        padding-bottom: 0 !important;
        padding-left: 0.75rem !important;
        padding-right: 0.75rem !important;
        max-width: 100% !important;
      }

      div[data-testid="stCustomComponentV1"] iframe {
        width: 100% !important;
        height: calc(100vh - 58px) !important;
        min-height: 700px !important;
        border: 1px solid rgba(143, 169, 154, 0.25) !important;
        border-radius: 12px !important;
        display: block !important;
      }
    </style>
    """,
    unsafe_allow_html=True,
)

view_col_left, view_col_right = st.columns([3, 2])
with view_col_left:
    view_mode = st.radio(
        "Workspace View",
        options=[
            "Interactive Dashboard (5 Visuals + Player Showcase)",
            "Python EDA & Research Questions (Pandas / NumPy)",
        ],
        horizontal=True,
        label_visibility="collapsed",
    )
with view_col_right:
    st.caption("TOUCHLINE · Scenario 1: Player Injuries & Team Performance Intelligence")

if view_mode.startswith("Interactive Dashboard"):
    if not (DIST_DIR / "index.html").exists():
        st.error(
            "Production bundle not found in `dist/`. Run `npm run build` before launching `streamlit run app.py`."
        )
        st.stop()

    _touchline_component = components.declare_component("touchline", path=str(DIST_DIR))
    _touchline_component(key="touchline_app")
else:
    eda = get_cached_eda()
    stats = eda.recovery_stats

    st.title("Python Preprocessing, EDA & Research Brief (Scenario 1)")
    st.caption(
        "Computed live via `analysis/eda_pipeline.py` using Pandas (`groupby().agg()`, `.pivot_table()`, datetime parsing) and NumPy."
    )

    k1, k2, k3, k4, k5 = st.columns(5)
    k1.metric("Cleaned Rows", f"{eda.raw_rows}")
    k2.metric("Valid Recovery Spells", f"{int(stats['valid_spells'])}")
    k3.metric("Mean Recovery", f"{stats['mean_days']:.2f} d")
    k4.metric("Median Recovery", f"{stats['median_days']:.1f} d")
    k5.metric("IQR (25th–75th)", f"{stats['q25_days']:.0f}–{stats['q75_days']:.0f} d")

    st.subheader("Research Questions & Data-Backed Findings")
    st.markdown(
        """
1. **Which injuries led to the biggest team performance drop?** — Measured via `performance_drop_index = avg_gd_before - avg_gd_missed`. Short-sample shocks like *Quarantine* (`+4.17` GD drop) and *Ligament injury* (`+3.33`), alongside high-frequency injuries like *Knee* and *Hamstring* spells, show measurable drops when key starters sit out.
2. **What was the team's win/loss record during player absence?** — Aggregated across `missed_wins`, `missed_draws`, and `missed_losses`: clubs with weaker depth such as **Burnley** (`40W–36D–89L`) and **Brentford** (`18W–24D–47L`) suffered steepest GD declines during absences.
3. **How did individual players perform after recovery?** — Comparing paired pre-injury vs. post-return match ratings reveals both strong rebounds (e.g., **Moise Kean** `+2.40`, **Richarlison** `+1.97`) and steep post-return dips (e.g., **Jacob Ramsey** `-2.10`, **Harry Maguire** `-1.73`).
4. **Are there specific months or clubs with frequent injury clusters?** — **December (95 spells)**, **January (74)**, and **November (70)** exhibit clear winter fixture-congestion peaks, aligning with UEFA Elite Club Injury Study findings on congested match calendars.
5. **Which clubs suffer most due to injuries?** — **Newcastle (120)**, **Everton (103)**, and **Man United (101)** logged the highest total spells, while **Brentford (`90.8d` avg layoff, `+0.62` GD drop)** and **Burnley (`+0.53` GD drop)** experienced the sharpest performance impact.
6. **How does player age relate to post-injury impact & recovery?** — Tracked via the Age vs. Performance Drop scatter plot and per-player phase summaries.
        """
    )

    tab_players, tab_clubs, tab_top5, tab_pivot, tab_phases = st.tabs(
        [
            "Most Injured Players (groupby)",
            "Club Summary (groupby)",
            "Top 5 High-Impact Injuries",
            "Pre/Post Pivot Table",
            "Player Phase Summary",
        ]
    )

    with tab_players:
        st.dataframe(eda.most_injured_players.round(2), width="stretch")

    with tab_clubs:
        st.dataframe(eda.club_injury_summary.round(2), width="stretch")

    with tab_top5:
        st.dataframe(eda.top5_impact_injuries.round(2), width="stretch")

    with tab_pivot:
        st.dataframe(eda.pre_post_pivot, width="stretch")

    with tab_phases:
        st.dataframe(eda.player_phase_summary, width="stretch")
