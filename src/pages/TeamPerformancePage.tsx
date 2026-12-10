import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calculator } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { InjuryRecord } from '../types/injury';
import {
  computeClubSummaries,
  formatNum,
  formatSigned,
  meanStrict,
} from '../utils/analytics';
import { TopInjuryDropBarChart } from '../components/visualizations/TopInjuryDropBarChart';
import { AgeVsDropScatterChart } from '../components/visualizations/AgeVsDropScatterChart';
import { Card, CardHeader, ChartTooltipCard, EmptyState } from '../components/UI';

interface TeamPerformancePageProps {
  records: InjuryRecord[];
}

export const TeamPerformancePage: React.FC<TeamPerformancePageProps> = ({
  records,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const clubSummaries = useMemo(() => computeClubSummaries(records), [records]);
  const allClubs = useMemo(() => clubSummaries.map((c) => c.club), [clubSummaries]);

  const [selectedCompareClubs, setSelectedCompareClubs] = useState<string[]>(() =>
    allClubs.slice(0, 4)
  );

  const activeCompareClubs = useMemo(() => {
    const valid = selectedCompareClubs.filter((c) => allClubs.includes(c));
    return valid.length > 0 ? valid : allClubs.slice(0, 4);
  }, [selectedCompareClubs, allClubs]);

  const toggleCompareClub = (club: string) => {
    setSelectedCompareClubs((prev) => {
      if (prev.includes(club)) {
        return prev.length > 1 ? prev.filter((c) => c !== club) : prev;
      }
      return prev.length >= 6 ? [...prev.slice(1), club] : [...prev, club];
    });
  };

  const seasonComparison = useMemo(() => {
    const bySeason = new Map<string, InjuryRecord[]>();
    for (const r of records) {
      const arr = bySeason.get(r.season) ?? [];
      arr.push(r);
      bySeason.set(r.season, arr);
    }
    return Array.from(bySeason.entries())
      .map(([season, list]) => ({
        season,
        count: list.length,
        avgGDBefore: meanStrict(list.map((r) => r.avgGDBefore)),
        avgGDMissed: meanStrict(list.map((r) => r.avgGDMissed)),
        avgDrop: meanStrict(list.map((r) => r.performanceDropIndex)),
      }))
      .sort((a, b) => a.season.localeCompare(b.season));
  }, [records]);

  const clubWDL = useMemo(() => {
    return clubSummaries.map((c) => {
      const total = c.missedWins + c.missedDraws + c.missedLosses;
      return {
        club: c.club,
        Wins: c.missedWins,
        Draws: c.missedDraws,
        Losses: c.missedLosses,
        winPct: total > 0 ? (c.missedWins / total) * 100 : 0,
        lossPct: total > 0 ? (c.missedLosses / total) * 100 : 0,
      };
    });
  }, [clubSummaries]);

  const comparedClubMetrics = useMemo(
    () => clubSummaries.filter((c) => activeCompareClubs.includes(c.club)),
    [clubSummaries, activeCompareClubs]
  );

  const gridColor = isDark ? '#2B3931' : '#E3E9E3';
  const tickColor = isDark ? '#9EADA3' : '#78847D';
  const primaryFill = isDark ? '#A6C7B2' : '#173D32';
  const secondaryFill = isDark ? '#779A86' : '#8FA99A';
  const negFill = isDark ? '#D9827C' : '#9E4742';

  if (records.length === 0) {
    return (
      <EmptyState
        title="No team performance records match current filters"
        description="Broaden your filters to inspect pre-injury and absence goal difference dynamics."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Methodology Banner */}
      <Card className="border-l-4 border-l-[#173D32] px-5 py-4 dark:border-l-[#A6C7B2]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-primary)]">
              <Calculator className="h-4 w-4" />
              Team Performance Drop Index Methodology
            </div>
            <p className="mt-1.5 text-[14px] font-medium text-[var(--text-primary)]">
              <code className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[13px]">
                Performance Drop Index = Avg Goal Difference Before Injury − Avg Goal Difference During Absence
              </code>
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-secondary)]">
              A positive index indicates a decline in goal difference during sampled absence matches compared to pre-injury matches. Each record captures up to three sampled matches per phase — treat these metrics as descriptive phase comparisons rather than full-season club standings, and do not infer sole causation.
            </p>
          </div>
        </div>
      </Card>

      {/* COMPULSORY VISUALIZATION 1: BAR CHART */}
      <TopInjuryDropBarChart records={records} badge="Assignment Viz 1" />

      {/* Pre-Injury GD vs Absence GD + W/D/L distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Pre-Injury vs Absence Goal Difference by Club"
            subtitle="Comparison of mean sampled GD before injury and during player absence."
          />
          <div className="h-[310px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={clubSummaries}
                margin={{ top: 10, right: 16, left: -10, bottom: 0 }}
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
                />
                <ReferenceLine y={0} stroke={tickColor} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof clubSummaries)[number];
                    return (
                      <ChartTooltipCard
                        title={item.club}
                        rows={[
                          { label: 'Pre-Injury GD', value: formatSigned(item.avgGDBefore, 2) },
                          { label: 'Absence GD', value: formatSigned(item.avgGDMissed, 2) },
                          {
                            label: 'Perf Drop Index',
                            value: formatSigned(item.avgPerfDrop, 2),
                            highlight: true,
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="avgGDBefore"
                  name="Pre-Injury Avg GD"
                  fill={primaryFill}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="avgGDMissed"
                  name="Absence Avg GD"
                  fill="#C4A46B"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Match Outcomes During Player Absence"
            subtitle="Win / Draw / Loss counts across sampled missed fixtures per club."
          />
          <div className="h-[310px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={clubWDL}
                margin={{ top: 10, right: 16, left: -10, bottom: 0 }}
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
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof clubWDL)[number];
                    return (
                      <ChartTooltipCard
                        title={`${item.club} Absence Matches`}
                        rows={[
                          { label: 'Wins', value: `${item.Wins} (${item.winPct.toFixed(1)}%)` },
                          { label: 'Draws', value: String(item.Draws) },
                          { label: 'Losses', value: `${item.Losses} (${item.lossPct.toFixed(1)}%)` },
                        ]}
                      />
                    );
                  }}
                />
                <Bar dataKey="Wins" stackId="a" fill={primaryFill} />
                <Bar dataKey="Draws" stackId="a" fill={secondaryFill} />
                <Bar dataKey="Losses" stackId="a" fill={negFill} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* COMPULSORY VISUALIZATION 4: SCATTER PLOT */}
      <AgeVsDropScatterChart records={records} badge="Assignment Viz 4" />

      {/* Multi-Club Comparison + Season Comparison */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Multi-Club Comparison Matrix"
            subtitle="Select clubs below to compare injury burden, recovery days, drop index, and absence W-D-L."
          />
          <div className="border-b border-[var(--border-subtle)] px-5 py-3">
            <div className="flex flex-wrap gap-1.5">
              {allClubs.map((club) => {
                const selected = activeCompareClubs.includes(club);
                return (
                  <button
                    key={club}
                    type="button"
                    onClick={() => toggleCompareClub(club)}
                    className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                      selected
                        ? 'border-[var(--brand-primary)] bg-[var(--bg-elevated)] text-[var(--brand-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {club}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  <th className="px-4 py-3">Club</th>
                  <th className="px-4 py-3 text-right">Records</th>
                  <th className="px-4 py-3 text-right">Avg Recovery</th>
                  <th className="px-4 py-3 text-right">Pre GD</th>
                  <th className="px-4 py-3 text-right">Absence GD</th>
                  <th className="px-4 py-3 text-right">Drop Index</th>
                  <th className="px-4 py-3 text-right">Win % (Absent)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {comparedClubMetrics.map((c) => (
                  <tr key={c.club} className="hover:bg-[var(--bg-elevated)]">
                    <td className="px-4 py-3 font-semibold">{c.club}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.totalInjuries}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNum(c.avgRecoveryDays, 1)}d
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatSigned(c.avgGDBefore, 2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatSigned(c.avgGDMissed, 2)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#C4A46B]">
                      {formatSigned(c.avgPerfDrop, 2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {c.missedWinRatePct !== null ? `${c.missedWinRatePct.toFixed(1)}%` : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Season-by-Season Shift"
            subtitle="Average GD drop across campaigns."
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  <th className="px-4 py-3">Season</th>
                  <th className="px-4 py-3 text-right">Spells</th>
                  <th className="px-4 py-3 text-right">Pre GD</th>
                  <th className="px-4 py-3 text-right">Missed GD</th>
                  <th className="px-4 py-3 text-right">Drop</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {seasonComparison.map((s) => (
                  <tr key={s.season} className="hover:bg-[var(--bg-elevated)]">
                    <td className="px-4 py-3 font-semibold tabular-nums">{s.season}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{s.count}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatSigned(s.avgGDBefore, 2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatSigned(s.avgGDMissed, 2)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#C4A46B]">
                      {formatSigned(s.avgDrop, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
