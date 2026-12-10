import html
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


def esc(val: object) -> str:
    """Escape dynamic text for safe HTML card rendering."""
    return html.escape(str(val))


def render_html(markup: str) -> None:
    """Render HTML cleanly without Markdown 4-space code-block misparsing."""
    compact = "\n".join(line.strip() for line in markup.splitlines() if line.strip())
    st.markdown(compact, unsafe_allow_html=True)


# Shared TOUCHLINE dark-forest styling for top mode switcher and Python EDA view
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

      .stApp {
        background-color: #111916;
        color: #edf3ee;
      }

      /* Segmented pill switcher styling for top st.radio */
      div[data-testid="stRadio"] > div[role="radiogroup"] {
        display: inline-flex;
        flex-wrap: wrap;
        gap: 6px;
        background: #19231f;
        border: 1px solid #2b3931;
        border-radius: 10px;
        padding: 4px;
      }

      div[data-testid="stRadio"] label {
        margin: 0 !important;
        padding: 5px 12px !important;
        border-radius: 7px !important;
        background: transparent;
        border: 1px solid transparent;
        transition: all 0.18s ease;
      }

      div[data-testid="stRadio"] label:has(input:checked) {
        background: #202d27 !important;
        border-color: #3a4f43 !important;
      }

      div[data-testid="stRadio"] label p {
        font-size: 12.5px !important;
        font-weight: 600 !important;
        color: #9eada3 !important;
      }

      div[data-testid="stRadio"] label:has(input:checked) p {
        color: #a6c7b2 !important;
      }

      /* Hide native radio circle so pills look clean */
      div[data-testid="stRadio"] label > div:first-child {
        display: none !important;
      }

      /* TOUCHLINE editorial cards for Python EDA view */
      .tl-hero {
        background: radial-gradient(circle at 8% 20%, rgba(166, 199, 178, 0.14), rgba(25, 35, 31, 0.96) 55%);
        border: 1px solid #2b3931;
        border-radius: 14px;
        padding: 22px 24px;
        margin-top: 8px;
        margin-bottom: 18px;
      }

      .tl-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #c4a46b;
        background: rgba(196, 164, 107, 0.12);
        border: 1px solid rgba(196, 164, 107, 0.3);
        border-radius: 999px;
        padding: 3px 10px;
      }

      .tl-hero h1 {
        margin: 10px 0 6px 0;
        font-size: 26px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: #edf3ee;
      }

      .tl-hero p {
        margin: 0;
        font-size: 13.5px;
        color: #9eada3;
        line-height: 1.55;
      }

      .tl-kpi-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 20px;
      }

      @media (max-width: 1100px) {
        .tl-kpi-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      .tl-kpi-card {
        background: #19231f;
        border: 1px solid #2b3931;
        border-radius: 12px;
        padding: 15px 18px;
      }

      .tl-kpi-label {
        font-size: 10.5px;
        font-weight: 600;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: #9eada3;
      }

      .tl-kpi-val {
        margin-top: 6px;
        font-size: 26px;
        font-weight: 700;
        color: #edf3ee;
        font-variant-numeric: tabular-nums;
        line-height: 1.15;
      }

      .tl-kpi-val.brand { color: #a6c7b2; }
      .tl-kpi-val.gold { color: #c4a46b; }

      .tl-kpi-sub {
        margin-top: 5px;
        font-size: 11.5px;
        color: #9eada3;
      }

      .tl-section-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        margin: 8px 0 12px 0;
      }

      .tl-section-head h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 600;
        color: #edf3ee;
      }

      .tl-section-head span {
        font-size: 12px;
        color: #9eada3;
      }

      .tl-rq-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 22px;
      }

      @media (max-width: 1100px) {
        .tl-rq-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 720px) {
        .tl-rq-grid {
          grid-template-columns: 1fr;
        }
      }

      .tl-rq-card {
        background: #19231f;
        border: 1px solid #2b3931;
        border-radius: 12px;
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 10px;
      }

      .tl-rq-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .tl-rq-tag {
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: #779a86;
      }

      .tl-rq-pill {
        font-size: 11px;
        font-weight: 600;
        color: #c4a46b;
        background: #202d27;
        border: 1px solid #2b3931;
        border-radius: 6px;
        padding: 2px 8px;
        font-variant-numeric: tabular-nums;
      }

      .tl-rq-q {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        color: #edf3ee;
        line-height: 1.35;
      }

      .tl-rq-a {
        margin: 0;
        font-size: 12.5px;
        color: #9eada3;
        line-height: 1.5;
      }

      .tl-spotlight {
        background: #19231f;
        border: 1px solid #2b3931;
        border-radius: 10px;
        padding: 12px 14px;
        margin-bottom: 10px;
      }

      .tl-spotlight-title {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #9eada3;
      }

      .tl-spotlight-val {
        margin-top: 4px;
        font-size: 16px;
        font-weight: 700;
        color: #a6c7b2;
      }

      .tl-spotlight-sub {
        margin-top: 2px;
        font-size: 12px;
        color: #9eada3;
      }

      /* Clean Streamlit tabs styling */
      button[data-baseweb="tab"] {
        font-size: 13px !important;
        font-weight: 600 !important;
        color: #9eada3 !important;
      }

      button[data-baseweb="tab"][aria-selected="true"] {
        color: #a6c7b2 !important;
      }
    </style>
    """,
    unsafe_allow_html=True,
)

view_col_left, view_col_right = st.columns([3, 2], vertical_alignment="center")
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
    st.markdown(
        "<div style='text-align:right;font-size:12px;color:#9EADA3;font-weight:500;'>"
        "TOUCHLINE · Scenario 1: Player Injuries &amp; Team Performance Intelligence"
        "</div>",
        unsafe_allow_html=True,
    )

if view_mode.startswith("Interactive Dashboard"):
    # Lock outer container height so there is zero double-scrollbar around the iframe
    st.markdown(
        """
        <style>
          section[data-testid="stMain"],
          .stMainBlockContainer,
          div[data-testid="stMainBlockContainer"],
          div.block-container {
            padding: 0.35rem 0.65rem 0 0.65rem !important;
            max-width: 100% !important;
            overflow: hidden !important;
          }

          div[data-testid="stCustomComponentV1"] iframe {
            width: 100% !important;
            height: calc(100vh - 66px) !important;
            min-height: 680px !important;
            border: 1px solid #2b3931 !important;
            border-radius: 12px !important;
            display: block !important;
          }
        </style>
        """,
        unsafe_allow_html=True,
    )

    if not (DIST_DIR / "index.html").exists():
        st.error(
            "Production bundle not found in `dist/`. Run `npm run build` before launching `streamlit run app.py`."
        )
        st.stop()

    _touchline_component = components.declare_component("touchline", path=str(DIST_DIR))
    _touchline_component(key="touchline_app")
else:
    st.markdown(
        """
        <style>
          div.block-container {
            padding: 0.6rem 1.75rem 3rem 1.75rem !important;
            max-width: 1420px !important;
          }
        </style>
        """,
        unsafe_allow_html=True,
    )

    eda = get_cached_eda()
    stats = eda.recovery_stats
    df = eda.cleaned_df

    unique_players = int(df["player_name"].nunique())
    unique_clubs = int(df["club"].nunique())
    ongoing_count = int(df["is_ongoing_return"].sum())
    invalid_dates = int(eda.raw_rows - stats["valid_spells"] - ongoing_count)

    peak_month_row = eda.monthly_injury_counts.sort_values("spells", ascending=False).iloc[0]
    top_injury_row = eda.top5_impact_injuries.iloc[0]
    top_club_vol = eda.club_injury_summary.iloc[0]
    worst_drop_club = eda.club_injury_summary.sort_values("avg_perf_drop", ascending=False).iloc[0]
    top_rebound = eda.player_rating_shifts.iloc[0]
    steepest_dip = eda.player_rating_shifts.iloc[-1]
    top_injured_player = eda.most_injured_players.iloc[0]

    # Hero Banner
    render_html(
        """
        <div class="tl-hero">
          <span class="tl-badge">Scenario 1 · Python Data Pipeline (Pandas &amp; NumPy)</span>
          <h1>Exploratory Data Analysis &amp; Research Brief</h1>
          <p>
            Computed live from <code>player_injuries_impact.csv</code> via <code>analysis/eda_pipeline.py</code>.
            Includes datetime parsing, NaN &amp; typo cleaning, feature engineering (<code>avg_rating_before/after</code>,
            <code>performance_drop_index</code>), <code>groupby().agg()</code> summaries, and Club × Season <code>.pivot_table()</code> comparisons.
          </p>
        </div>
        """
    )

    # 5-Card KPI Strip
    render_html(
        f"""
        <div class="tl-kpi-grid">
          <div class="tl-kpi-card">
            <div class="tl-kpi-label">Cleaned Records</div>
            <div class="tl-kpi-val brand">{eda.raw_rows}</div>
            <div class="tl-kpi-sub">{unique_players} players · {unique_clubs} Premier League clubs</div>
          </div>
          <div class="tl-kpi-card">
            <div class="tl-kpi-label">Valid Recovery Spells</div>
            <div class="tl-kpi-val">{int(stats['valid_spells'])}</div>
            <div class="tl-kpi-sub">{ongoing_count} ongoing (&quot;Present&quot;) · {invalid_dates} invalid dates</div>
          </div>
          <div class="tl-kpi-card">
            <div class="tl-kpi-label">Mean / Median Layoff</div>
            <div class="tl-kpi-val">{stats['mean_days']:.1f}d / {stats['median_days']:.1f}d</div>
            <div class="tl-kpi-sub">Right-skewed recovery distribution</div>
          </div>
          <div class="tl-kpi-card">
            <div class="tl-kpi-label">IQR &amp; Max Layoff</div>
            <div class="tl-kpi-val gold">{stats['q25_days']:.0f}–{stats['q75_days']:.0f}d</div>
            <div class="tl-kpi-sub">Std dev {stats['std_days']:.1f}d · Max {stats['max_days']:.0f}d</div>
          </div>
          <div class="tl-kpi-card">
            <div class="tl-kpi-label">Peak Cluster Month</div>
            <div class="tl-kpi-val gold">{esc(peak_month_row['injury_month'])} ({int(peak_month_row['spells'])})</div>
            <div class="tl-kpi-sub">Winter fixture-congestion spike</div>
          </div>
        </div>
        """
    )

    # 6 Research Questions (2x3 Card Grid)
    render_html(
        """
        <div class="tl-section-head">
          <h2>6 Core Research Questions &amp; Evidence-Backed Findings</h2>
          <span>Step 1 &amp; Step 3 · Connected directly to live dataset aggregations</span>
        </div>
        """
    )

    rq_cards = [
        (
            "Q1 · Team Impact",
            f"+{top_injury_row['avg_perf_drop']:.2f} GD Drop",
            "Which injuries led to the biggest team performance drop?",
            f"{esc(top_injury_row['injury_type'])} posted the steepest average GD Drop Index "
            f"(+{top_injury_row['avg_perf_drop']:.2f} across {int(top_injury_row['spells'])} spells), "
            f"followed by Ligament and Elbow/Arm absences when key starters missed consecutive matches.",
        ),
        (
            "Q2 · Absence Record",
            f"{int(worst_drop_club['missed_wins'])}W–{int(worst_drop_club['missed_draws'])}D–{int(worst_drop_club['missed_losses'])}L",
            "What was the team's win/loss record during player absence?",
            f"Clubs with thinner rotation depth suffered most during absences: {esc(worst_drop_club['club'])} "
            f"recorded a +{worst_drop_club['avg_perf_drop']:.2f} GD drop ({int(worst_drop_club['missed_wins'])}W-"
            f"{int(worst_drop_club['missed_draws'])}D-{int(worst_drop_club['missed_losses'])}L) across sampled missed games.",
        ),
        (
            "Q3 · Comeback Form",
            f"+{top_rebound['rating_change']:.2f} / {steepest_dip['rating_change']:.2f}",
            "How did individual players perform after recovery?",
            f"Strongest rebound: {esc(top_rebound['player_name'])} ({esc(top_rebound['club'])}, "
            f"{top_rebound['avg_rating_before']:.2f} → {top_rebound['avg_rating_after']:.2f}). "
            f"Steepest dip: {esc(steepest_dip['player_name'])} ({steepest_dip['rating_change']:.2f}).",
        ),
        (
            "Q4 · Seasonality",
            f"{int(peak_month_row['spells'])} in {esc(peak_month_row['injury_month'])}",
            "Are there specific months or clubs with frequent injury clusters?",
            f"Yes — injury onset peaks during winter fixture congestion in {esc(peak_month_row['injury_month'])} "
            f"({int(peak_month_row['spells'])} spells), aligning with UEFA Elite Club Injury Study findings on congested match calendars.",
        ),
        (
            "Q5 · Club Burden",
            f"{int(top_club_vol['total_injuries'])} spells ({esc(top_club_vol['club'])})",
            "Which clubs suffer most due to injuries?",
            f"{esc(top_club_vol['club'])} logged the highest injury volume ({int(top_club_vol['total_injuries'])} spells "
            f"across {int(top_club_vol['unique_players'])} players), while {esc(worst_drop_club['club'])} saw the steepest "
            f"per-absence GD drop (+{worst_drop_club['avg_perf_drop']:.2f}).",
        ),
        (
            "Q6 · Player Workload",
            f"{int(top_injured_player['injury_spells'])} spells max",
            "Which players carry the heaviest repeat injury burden?",
            f"{esc(top_injured_player['player_name'])} ({esc(top_injured_player['club'])}) leads with "
            f"{int(top_injured_player['injury_spells'])} recorded spells (avg {top_injured_player['avg_recovery_days']:.1f}d layoff), "
            f"highlighting chronic availability risk for key squad starters.",
        ),
    ]

    rq_html_items = []
    for tag, pill, q_text, a_text in rq_cards:
        rq_html_items.append(
            f"""
            <div class="tl-rq-card">
              <div>
                <div class="tl-rq-top">
                  <span class="tl-rq-tag">{esc(tag)}</span>
                  <span class="tl-rq-pill">{esc(pill)}</span>
                </div>
                <h3 class="tl-rq-q" style="margin-top:8px;">{esc(q_text)}</h3>
              </div>
              <p class="tl-rq-a">{a_text}</p>
            </div>
            """
        )
    render_html(f"<div class='tl-rq-grid'>{''.join(rq_html_items)}</div>")

    # Interactive Python EDA Workbench
    render_html(
        """
        <div class="tl-section-head">
          <h2>Interactive Pandas &amp; NumPy EDA Tables</h2>
          <span>Step 2 &amp; Step 3 · groupby().agg(), .pivot_table(), and statistical summaries</span>
        </div>
        """
    )

    tab_players, tab_clubs, tab_top5, tab_pivot, tab_phases = st.tabs(
        [
            "Most Injured Players",
            "Club Summary & Absence W-D-L",
            "Top 5 Injuries & Comebacks",
            "Pre/Post Pivot & Monthly Clusters",
            "Player Phases & Cleaning Rules",
        ]
    )

    with tab_players:
        top3 = eda.most_injured_players.head(3)
        c1, c2, c3 = st.columns(3)
        for col_ui, (_, row) in zip((c1, c2, c3), top3.iterrows()):
            with col_ui:
                rec_txt = (
                    f"{row['avg_recovery_days']:.1f}d avg layoff"
                    if row["avg_recovery_days"] == row["avg_recovery_days"]
                    else "N/A"
                )
                render_html(
                    f"""
                    <div class="tl-spotlight">
                      <div class="tl-spotlight-title">{esc(row['club'])} · {esc(row['position'])}</div>
                      <div class="tl-spotlight-val">{esc(row['player_name'])} — {int(row['injury_spells'])} spells</div>
                      <div class="tl-spotlight-sub">{rec_txt} · Rating Δ {row['avg_rating_change']:+.2f}</div>
                    </div>
                    """
                )

        chart_df = eda.most_injured_players.head(12).set_index("player_name")[["injury_spells"]]
        st.bar_chart(chart_df, color="#A6C7B2", height=250)
        st.dataframe(
            eda.most_injured_players.round(2),
            width="stretch",
            hide_index=True,
            column_config={
                "player_name": "Player",
                "club": "Club",
                "position": "Position",
                "injury_spells": st.column_config.NumberColumn("Spells", format="%d"),
                "avg_recovery_days": st.column_config.NumberColumn("Avg Recovery", format="%.1f d"),
                "avg_rating_before": st.column_config.NumberColumn("Pre Avg", format="%.2f"),
                "avg_rating_after": st.column_config.NumberColumn("Post Avg", format="%.2f"),
                "avg_rating_change": st.column_config.NumberColumn("Rating Δ", format="%+.2f"),
            },
        )

    with tab_clubs:
        club_chart = eda.club_injury_summary.set_index("club")[["total_injuries"]]
        st.bar_chart(club_chart, color="#C4A46B", height=240)
        st.dataframe(
            eda.club_injury_summary.round(2),
            width="stretch",
            hide_index=True,
            column_config={
                "club": "Club",
                "total_injuries": st.column_config.NumberColumn("Total Spells", format="%d"),
                "unique_players": st.column_config.NumberColumn("Players", format="%d"),
                "avg_recovery_days": st.column_config.NumberColumn("Avg Recovery", format="%.1f d"),
                "avg_gd_before": st.column_config.NumberColumn("GD Before", format="%+.2f"),
                "avg_gd_missed": st.column_config.NumberColumn("GD Missed", format="%+.2f"),
                "avg_perf_drop": st.column_config.NumberColumn("Drop Index", format="%+.2f"),
                "missed_wins": st.column_config.NumberColumn("Miss W", format="%d"),
                "missed_draws": st.column_config.NumberColumn("Miss D", format="%d"),
                "missed_losses": st.column_config.NumberColumn("Miss L", format="%d"),
            },
        )

    with tab_top5:
        st.markdown("##### Top 5 Injuries by Team Performance Drop Index (`avg_gd_before - avg_gd_missed`)")
        st.dataframe(
            eda.top5_impact_injuries.round(2),
            width="stretch",
            hide_index=True,
            column_config={
                "injury_type": "Injury Diagnosis",
                "spells": st.column_config.NumberColumn("Spells", format="%d"),
                "avg_perf_drop": st.column_config.NumberColumn("Avg GD Drop", format="%+.2f"),
                "avg_gd_before": st.column_config.NumberColumn("Pre GD", format="%+.2f"),
                "avg_gd_missed": st.column_config.NumberColumn("Missed GD", format="%+.2f"),
                "avg_recovery_days": st.column_config.NumberColumn("Avg Recovery", format="%.1f d"),
            },
        )

        col_up, col_down = st.columns(2)
        with col_up:
            st.markdown("##### Top 5 Post-Injury Comebacks")
            st.dataframe(
                eda.player_rating_shifts.head(5).round(2),
                width="stretch",
                hide_index=True,
                column_config={
                    "player_name": "Player",
                    "club": "Club",
                    "injury_type": "Injury",
                    "season": "Season",
                    "avg_rating_before": st.column_config.NumberColumn("Pre", format="%.2f"),
                    "avg_rating_after": st.column_config.NumberColumn("Post", format="%.2f"),
                    "rating_change": st.column_config.NumberColumn("Δ", format="%+.2f"),
                    "recovery_days": st.column_config.NumberColumn("Days", format="%.0f d"),
                },
            )
        with col_down:
            st.markdown("##### Steepest 5 Post-Return Rating Dips")
            st.dataframe(
                eda.player_rating_shifts.tail(5).iloc[::-1].round(2),
                width="stretch",
                hide_index=True,
                column_config={
                    "player_name": "Player",
                    "club": "Club",
                    "injury_type": "Injury",
                    "season": "Season",
                    "avg_rating_before": st.column_config.NumberColumn("Pre", format="%.2f"),
                    "avg_rating_after": st.column_config.NumberColumn("Post", format="%.2f"),
                    "rating_change": st.column_config.NumberColumn("Δ", format="%+.2f"),
                    "recovery_days": st.column_config.NumberColumn("Days", format="%.0f d"),
                },
            )

    with tab_pivot:
        pivot_metric = st.selectbox(
            "Select `.pivot_table()` metric (Club × Season)",
            options=[
                ("avg_rating_before", "Pre-Injury Average Match Rating"),
                ("avg_rating_after", "Post-Return Average Match Rating"),
                ("performance_drop_index", "Team Performance Drop Index (GD)"),
            ],
            format_func=lambda opt: opt[1],
        )
        st.dataframe(eda.pre_post_pivot[pivot_metric[0]].round(2), width="stretch")

        st.markdown("##### Monthly Injury Onset Distribution (Jan – Dec)")
        month_chart_df = eda.monthly_injury_counts.set_index("injury_month")[["spells"]]
        st.bar_chart(month_chart_df, color="#A6C7B2", height=240)

    with tab_phases:
        search_phase = st.text_input(
            "Filter player phase summary by name",
            placeholder="Type a player name (e.g. Saka, Son, Wilson)…",
        )
        phase_df = eda.player_phase_summary
        if search_phase.strip():
            phase_df = phase_df[
                phase_df["player_name"].str.contains(search_phase.strip(), case=False, na=False)
            ]
        st.dataframe(
            phase_df,
            width="stretch",
            hide_index=True,
            column_config={
                "player_name": "Player",
                "spells": st.column_config.NumberColumn("Spells", format="%d"),
                "avg_gd_before": st.column_config.NumberColumn("Pre GD", format="%+.2f"),
                "avg_gd_during_absence": st.column_config.NumberColumn("Missed GD", format="%+.2f"),
                "avg_gd_after": st.column_config.NumberColumn("Post GD", format="%+.2f"),
                "avg_rating_before": st.column_config.NumberColumn("Pre Rating", format="%.2f"),
                "avg_rating_after": st.column_config.NumberColumn("Post Rating", format="%.2f"),
            },
        )

        with st.expander("Step 2 Data Cleaning & Feature Engineering Rules Applied"):
            st.markdown(
                """
- **Missing Values (`NaNs`)**: Converts `N.A.`, `NA`, `null`, empty strings, zero ratings (`0`), and malformed entries (`5..8`) to `NaN` rather than inventing values.
- **Datetime Parsing & Guardrails**: Normalizes irregular comma spacing (`Oct 20,2019`), parses UTC `datetime`, marks `Present` as ongoing, and excludes implausible/reversed dates (`Mar 7, 0202`, negative spans).
- **Label Normalization**: Fixes typos (`acob Ramsey` → `Jacob Ramsey`, `Scott McToMinay` → `Scott McTominay`, `ack injury` → `Back injury`) and strips `(S)` sub markers cleanly.
- **Engineered Features**: `avg_rating_before`, `avg_rating_after`, `rating_change`, `avg_gd_before`, `avg_gd_missed`, `avg_gd_after`, `performance_drop_index`, and `recovery_days`.
                """
            )
