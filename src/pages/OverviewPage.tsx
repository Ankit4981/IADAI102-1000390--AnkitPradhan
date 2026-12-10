import React, { useMemo } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Clock,
  Sparkles,
  TrendingDown,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { InjuryRecord, NavPage } from '../types/injury';
import {
  computeClubSummaries,
  computeOverviewKPIs,
  formatNum,
  formatSigned,
  generateAutoInsights,
  meanStrict,
} from '../utils/analytics';
import { MONTHS_SHORT } from '../utils/dataProcessor';
import { Card, CardHeader, ChartTooltipCard, EmptyState, KPICard } from '../components/UI';

interface OverviewPageProps {
  records: InjuryRecord[];
  onNavigate: (page: NavPage) => void;
  onInspectPlayer: (playerName: string) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  records,
  onNavigate,
  onInspectPlayer,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const kpis = useMemo(() => computeOverviewKPIs(records), [records]);
  const insights = useMemo(() => generateAutoInsights(records), [records]);
  const clubSummaries = useMemo(() => computeClubSummaries(records), [records]);

  const monthlyTrend = useMemo(() => {
    const counts = MONTHS_SHORT.map((m, idx) => ({
      month: m,
      monthIndex: idx,
      injuries: 0,
      avgRecovery: null as number | null,
      recoveries: [] as number[],
    }));
    for (const r of records) {
      if (r.injuryMonthIndex !== null) {
        counts[r.injuryMonthIndex].injuries += 1;
        if (r.recoveryDays !== null) {
          counts[r.injuryMonthIndex].recoveries.push(r.recoveryDays);
        }
      }
    }
    return counts.map((c) => ({
      month: c.month,
      injuries: c.injuries,
      avgRecovery:
        c.recoveries.length > 0
          ? Number((c.recoveries.reduce((a, b) => a + b, 0) / c.recoveries.length).toFixed(1))
          : null,
    }));
  }, [records]);

  const topCategories = useMemo(() => {
    const grouped = new Map<string, InjuryRecord[]>();
    for (const r of records) {
      const arr = grouped.get(r.injuryCategory) ?? [];
      arr.push(r);
      grouped.set(r.injuryCategory, arr);
    }
    return Array.from(grouped.entries())
      .map(([category, list]) => ({
        category,
        count: list.length,
        avgRecovery: meanStrict(list.map((i) => i.recoveryDays)),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [records]);

  const highlights = useMemo(() => {
    const validDrops = records
      .filter((r) => r.performanceDropIndex !== null)
      .sort((a, b) => (b.performanceDropIndex ?? 0) - (a.performanceDropIndex ?? 0));
    const validRebounds = records
      .filter((r) => r.ratingChange !== null)
      .sort((a, b) => (b.ratingChange ?? 0) - (a.ratingChange ?? 0));
    const longestLayoffs = records
      .filter((r) => r.recoveryDays !== null)
      .sort((a, b) => (b.recoveryDays ?? 0) - (a.recoveryDays ?? 0));

    return {
      steepestDrop: validDrops[0] ?? null,
      topRebound: validRebounds[0] ?? null,
      longestLayoff: longestLayoffs[0] ?? null,
      biggestRatingDip: validRebounds[validRebounds.length - 1] ?? null,
    };
  }, [records]);

  const gridColor = isDark ? '#2B3931' : '#E3E9E3';
  const tickColor = isDark ? '#9EADA3' : '#78847D';
  const primaryFill = isDark ? '#A6C7B2' : '#173D32';
  const secondaryFill = isDark ? '#779A86' : '#8FA99A';

  if (records.length === 0) {
    return (
      <EmptyState
        title="No records match the current filters"
        description="Reset or broaden your season, club, position, or date range filters to restore the executive overview."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KPICard
          label="Injury Records"
          value={String(kpis.totalRecords)}
          helper="Filtered availability spells"
          accent="brand"
          icon={<Activity className="h-4 w-4" />}
        />
        <KPICard
          label="Unique Players"
          value={String(kpis.uniquePlayers)}
          helper="Distinct squad members"
          icon={<Users className="h-4 w-4" />}
        />
        <KPICard
          label="Clubs Analysed"
          value={String(kpis.clubsAnalysed)}
          helper="Premier League cohorts"
          icon={<Building2 className="h-4 w-4" />}
        />
        <KPICard
          label="Avg Recovery"
          value={kpis.avgRecoveryDays !== null ? `${kpis.avgRecoveryDays.toFixed(1)}d` : 'N/A'}
          helper={`Across ${kpis.recoverySampleCount} valid spells`}
          icon={<Clock className="h-4 w-4" />}
        />
        <KPICard
          label="Avg Perf Drop"
          value={formatSigned(kpis.avgPerformanceDrop, 2)}
          helper={`GD drop (${kpis.perfDropSampleCount} spells)`}
          accent={
            kpis.avgPerformanceDrop !== null && kpis.avgPerformanceDrop > 0
              ? 'gold'
              : 'default'
          }
          icon={<TrendingDown className="h-4 w-4" />}
        />
        <KPICard
          label="Post-Recovery Δ"
          value={formatSigned(kpis.avgRatingChange, 2)}
          helper={`Match rating (${kpis.ratingChangeSampleCount} spells)`}
          accent={
            kpis.avgRatingChange !== null && kpis.avgRatingChange >= 0
              ? 'brand'
              : 'negative'
          }
          icon={
            (kpis.avgRatingChange ?? 0) >= 0 ? (
              <ArrowUpRight className="h-4 w-4" />
            ) : (
              <ArrowDownRight className="h-4 w-4" />
            )
          }
        />
      </div>

      {/* Automatic Data-Backed Insights */}
      <Card>
        <CardHeader
          title="Automated Analytical Insights"
          subtitle="Observations computed dynamically from the filtered dataset — zero fabricated metrics."
          action={
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#C4A46B]">
              <Sparkles className="h-3.5 w-3.5" />
              Live Dataset Calculations
            </span>
          }
        />
        <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-3">
          {insights.map((ins) => (
            <div
              key={ins.id}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-secondary)]">
                  {ins.category}
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand-primary)] tabular-nums">
                  {ins.metricValue}
                </span>
              </div>
              <h4 className="mt-2 text-[14px] font-semibold text-[var(--text-primary)]">
                {ins.headline}
              </h4>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                {ins.detail}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Row 1: Monthly Trend & Club Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Monthly Injury Frequency Trend"
            subtitle="Injury spells grouped by calendar month of injury onset."
            action={
              <button
                type="button"
                onClick={() => onNavigate('injury-analysis')}
                className="text-[12px] font-medium text-[var(--brand-primary)] hover:underline"
              >
                Explore Injury Analysis →
              </button>
            }
          />
          <div className="h-[290px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="touchlineArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={primaryFill} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={primaryFill} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as (typeof monthlyTrend)[number];
                    return (
                      <ChartTooltipCard
                        title={`${pt.month} Injury Onsets`}
                        rows={[
                          { label: 'Records', value: String(pt.injuries), highlight: true },
                          {
                            label: 'Avg Recovery',
                            value: pt.avgRecovery !== null ? `${pt.avgRecovery} days` : 'N/A',
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="injuries"
                  stroke={primaryFill}
                  strokeWidth={2.2}
                  fill="url(#touchlineArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Injury Distribution by Club"
            subtitle="Total recorded spells and average recovery duration per club."
            action={
              <button
                type="button"
                onClick={() => onNavigate('team-performance')}
                className="text-[12px] font-medium text-[var(--brand-primary)] hover:underline"
              >
                Team Performance →
              </button>
            }
          />
          <div className="h-[290px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={clubSummaries}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="club"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(166,199,178,0.06)' : 'rgba(23,61,50,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const c = payload[0].payload as (typeof clubSummaries)[number];
                    return (
                      <ChartTooltipCard
                        title={c.club}
                        rows={[
                          { label: 'Injury Records', value: String(c.totalInjuries), highlight: true },
                          { label: 'Unique Players', value: String(c.uniquePlayers) },
                          { label: 'Avg Recovery', value: `${formatNum(c.avgRecoveryDays, 1)} days` },
                          { label: 'Perf Drop Index', value: formatSigned(c.avgPerfDrop, 2) },
                        ]}
                      />
                    );
                  }}
                />
                <Bar dataKey="totalInjuries" fill={primaryFill} radius={[5, 5, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Row 2: Common Categories & Recovery Duration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Most Common Injury Categories"
            subtitle="Top 8 normalized injury diagnoses by frequency."
          />
          <div className="h-[300px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topCategories}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={155}
                  tick={{ fill: isDark ? '#EDF3EE' : '#252D29', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: string) => (v.length > 21 ? `${v.slice(0, 19)}…` : v)}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(166,199,178,0.06)' : 'rgba(23,61,50,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof topCategories)[number];
                    return (
                      <ChartTooltipCard
                        title={item.category}
                        rows={[
                          { label: 'Record Count', value: String(item.count), highlight: true },
                          {
                            label: 'Avg Recovery',
                            value: `${formatNum(item.avgRecovery, 1)} days`,
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Bar dataKey="count" fill={secondaryFill} radius={[0, 5, 5, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Average Recovery Duration by Club"
            subtitle="Mean days between Date of Injury and Date of Return (excluding ongoing & invalid dates)."
          />
          <div className="h-[300px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={clubSummaries.filter((c) => c.avgRecoveryDays !== null)}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                  tickFormatter={(v: number) => `${v}d`}
                />
                <YAxis
                  type="category"
                  dataKey="club"
                  width={110}
                  tick={{ fill: isDark ? '#EDF3EE' : '#252D29', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(166,199,178,0.06)' : 'rgba(23,61,50,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof clubSummaries)[number];
                    return (
                      <ChartTooltipCard
                        title={item.club}
                        rows={[
                          {
                            label: 'Avg Recovery',
                            value: `${formatNum(item.avgRecoveryDays, 1)} days`,
                            highlight: true,
                          },
                          { label: 'Total Spells', value: String(item.totalInjuries) },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="avgRecoveryDays"
                  fill={primaryFill}
                  radius={[0, 5, 5, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Club Performance Comparison Table + Highlights */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Club Performance Comparison"
            subtitle="Sampled goal difference (up to 3 matches per phase) and absence outcomes."
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  <th className="px-4 py-3">Club</th>
                  <th className="px-4 py-3 text-right">Records</th>
                  <th className="px-4 py-3 text-right">Avg Days</th>
                  <th className="px-4 py-3 text-right">Pre GD</th>
                  <th className="px-4 py-3 text-right">Missed GD</th>
                  <th className="px-4 py-3 text-right">Drop Index</th>
                  <th className="px-4 py-3 text-right">Absence W-D-L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {clubSummaries.map((c) => (
                  <tr key={c.club} className="hover:bg-[var(--bg-elevated)]">
                    <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">{c.club}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.totalInjuries}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--text-secondary)]">
                      {formatNum(c.avgRecoveryDays, 1)}d
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatSigned(c.avgGDBefore, 2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatSigned(c.avgGDMissed, 2)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      <span
                        className={
                          (c.avgPerfDrop ?? 0) > 0
                            ? 'text-[#C4A46B]'
                            : 'text-[var(--brand-primary)]'
                        }
                      >
                        {formatSigned(c.avgPerfDrop, 2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--text-secondary)]">
                      {c.missedWins}-{c.missedDraws}-{c.missedLosses}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Analytical Highlights"
            subtitle="Notable individual spells within the current filter."
          />
          <div className="divide-y divide-[var(--border-subtle)]">
            {highlights.topRebound && (
              <div className="px-5 py-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--brand-primary)]">
                  Top Rating Rebound
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectPlayer(highlights.topRebound!.playerName)}
                    className="text-[14px] font-semibold text-[var(--text-primary)] hover:underline"
                  >
                    {highlights.topRebound.playerName}
                  </button>
                  <span className="text-[13px] font-semibold text-[var(--brand-primary)] tabular-nums">
                    {formatSigned(highlights.topRebound.ratingChange, 2)}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  {highlights.topRebound.club} · {highlights.topRebound.injuryCategory} (
                  {highlights.topRebound.season})
                </p>
              </div>
            )}

            {highlights.steepestDrop && (
              <div className="px-5 py-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#C4A46B]">
                  Steepest Team GD Drop
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectPlayer(highlights.steepestDrop!.playerName)}
                    className="text-[14px] font-semibold text-[var(--text-primary)] hover:underline"
                  >
                    {highlights.steepestDrop.playerName}
                  </button>
                  <span className="text-[13px] font-semibold text-[#C4A46B] tabular-nums">
                    {formatSigned(highlights.steepestDrop.performanceDropIndex, 2)} GD
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  {highlights.steepestDrop.club} · {highlights.steepestDrop.injuryCategory} (
                  {highlights.steepestDrop.season})
                </p>
              </div>
            )}

            {highlights.longestLayoff && (
              <div className="px-5 py-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  Longest Valid Recovery
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectPlayer(highlights.longestLayoff!.playerName)}
                    className="text-[14px] font-semibold text-[var(--text-primary)] hover:underline"
                  >
                    {highlights.longestLayoff.playerName}
                  </button>
                  <span className="text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
                    {highlights.longestLayoff.recoveryDays} days
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  {highlights.longestLayoff.club} · {highlights.longestLayoff.injuryCategory}
                </p>
              </div>
            )}

            {highlights.biggestRatingDip && (
              <div className="px-5 py-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--status-neg)]">
                  Sharpest Post-Return Dip
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectPlayer(highlights.biggestRatingDip!.playerName)}
                    className="text-[14px] font-semibold text-[var(--text-primary)] hover:underline"
                  >
                    {highlights.biggestRatingDip.playerName}
                  </button>
                  <span className="text-[13px] font-semibold text-[var(--status-neg)] tabular-nums">
                    {formatSigned(highlights.biggestRatingDip.ratingChange, 2)}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  {highlights.biggestRatingDip.club} · {highlights.biggestRatingDip.injuryCategory}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
