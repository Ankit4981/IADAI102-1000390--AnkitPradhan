import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { InjuryRecord } from '../types/injury';
import { computeClubSummaries, formatNum, meanStrict } from '../utils/analytics';
import { MONTHS_SHORT } from '../utils/dataProcessor';
import { ClubMonthHeatmap } from '../components/visualizations/ClubMonthHeatmap';
import { Card, CardHeader, ChartTooltipCard, EmptyState } from '../components/UI';

interface InjuryAnalysisPageProps {
  records: InjuryRecord[];
  onInspectPlayer: (playerName: string) => void;
}

export const InjuryAnalysisPage: React.FC<InjuryAnalysisPageProps> = ({
  records,
  onInspectPlayer,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const [localPosition, setLocalPosition] = useState('All');
  const [localSeason, setLocalSeason] = useState('All');

  const positions = useMemo(
    () => Array.from(new Set(records.map((r) => r.position))).sort(),
    [records]
  );
  const seasons = useMemo(
    () => Array.from(new Set(records.map((r) => r.season))).sort(),
    [records]
  );

  const scopedRecords = useMemo(() => {
    return records.filter((r) => {
      if (localPosition !== 'All' && r.position !== localPosition) return false;
      if (localSeason !== 'All' && r.season !== localSeason) return false;
      return true;
    });
  }, [records, localPosition, localSeason]);

  const byInjuryType = useMemo(() => {
    const map = new Map<string, InjuryRecord[]>();
    for (const r of scopedRecords) {
      const arr = map.get(r.injuryCategory) ?? [];
      arr.push(r);
      map.set(r.injuryCategory, arr);
    }
    return Array.from(map.entries())
      .map(([injury, list]) => ({
        injury,
        count: list.length,
        avgRecovery: meanStrict(list.map((i) => i.recoveryDays)),
      }))
      .sort((a, b) => b.count - a.count);
  }, [scopedRecords]);

  const recoveryByInjuryType = useMemo(() => {
    return byInjuryType
      .filter((i) => i.avgRecovery !== null && i.count >= 2)
      .sort((a, b) => (b.avgRecovery ?? 0) - (a.avgRecovery ?? 0))
      .slice(0, 10);
  }, [byInjuryType]);

  const bySeason = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of scopedRecords) {
      map.set(r.season, (map.get(r.season) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([season, count]) => ({ season, count }))
      .sort((a, b) => a.season.localeCompare(b.season));
  }, [scopedRecords]);

  const byMonth = useMemo(() => {
    const counts = MONTHS_SHORT.map((m, i) => ({ month: m, idx: i, count: 0 }));
    for (const r of scopedRecords) {
      if (r.injuryMonthIndex !== null) counts[r.injuryMonthIndex].count += 1;
    }
    return counts;
  }, [scopedRecords]);

  const clubSummaries = useMemo(() => computeClubSummaries(scopedRecords), [scopedRecords]);

  const byPosition = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of scopedRecords) {
      map.set(r.position, (map.get(r.position) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([position, count]) => ({ position, count }))
      .sort((a, b) => b.count - a.count);
  }, [scopedRecords]);

  const ageDistribution = useMemo(() => {
    const buckets = [
      { label: '18–21', min: 18, max: 21, count: 0 },
      { label: '22–25', min: 22, max: 25, count: 0 },
      { label: '26–29', min: 26, max: 29, count: 0 },
      { label: '30–33', min: 30, max: 33, count: 0 },
      { label: '34+', min: 34, max: 99, count: 0 },
    ];
    for (const r of scopedRecords) {
      if (r.age === null) continue;
      const b = buckets.find((bk) => r.age! >= bk.min && r.age! <= bk.max);
      if (b) b.count += 1;
    }
    return buckets;
  }, [scopedRecords]);

  const frequentPlayers = useMemo(() => {
    const map = new Map<string, InjuryRecord[]>();
    for (const r of scopedRecords) {
      const arr = map.get(r.playerName) ?? [];
      arr.push(r);
      map.set(r.playerName, arr);
    }
    return Array.from(map.entries())
      .map(([playerName, list]) => {
        const clubs = Array.from(new Set(list.map((i) => i.club))).join(', ');
        const validDays = list.map((i) => i.recoveryDays).filter((d): d is number => d !== null);
        const totalDays = validDays.reduce((a, b) => a + b, 0);
        return {
          playerName,
          clubs,
          position: list[0].position,
          spells: list.length,
          totalDays: validDays.length > 0 ? totalDays : null,
          avgDays: validDays.length > 0 ? totalDays / validDays.length : null,
        };
      })
      .sort((a, b) => b.spells - a.spells || (b.totalDays ?? 0) - (a.totalDays ?? 0))
      .slice(0, 12);
  }, [scopedRecords]);

  const gridColor = isDark ? '#2B3931' : '#E3E9E3';
  const tickColor = isDark ? '#9EADA3' : '#78847D';
  const primaryFill = isDark ? '#A6C7B2' : '#173D32';
  const secondaryFill = isDark ? '#779A86' : '#8FA99A';

  return (
    <div className="space-y-6">
      {/* Local Interactive Filter Bar + Clinical Disclaimer */}
      <Card className="px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
            <Info className="h-4 w-4 shrink-0 text-[#C4A46B]" />
            <span>
              Injury categories reflect normalized dataset labels. No clinical severity tiers are inferred or fabricated.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter injury analysis by season"
              value={localSeason}
              onChange={(e) => setLocalSeason(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12px] font-medium text-[var(--text-primary)]"
            >
              <option value="All">All Filtered Seasons</option>
              {seasons.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter injury analysis by position"
              value={localPosition}
              onChange={(e) => setLocalPosition(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12px] font-medium text-[var(--text-primary)]"
            >
              <option value="All">All Positions</option>
              {positions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {scopedRecords.length === 0 ? (
        <EmptyState
          title="No injury records match these filters"
          description="Broaden the season or position filter to view injury frequency and recovery breakdowns."
        />
      ) : (
        <>
          {/* COMPULSORY VISUALIZATION 3: HEATMAP */}
          <ClubMonthHeatmap records={scopedRecords} badge="Assignment Viz 3" />

          {/* Common Injury Types + Recovery by Injury Type */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Most Common Injury Types"
                subtitle="Top 10 recorded injury categories by frequency."
              />
              <div className="h-[340px] p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={byInjuryType.slice(0, 10)}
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
                      dataKey="injury"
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
                        const item = payload[0].payload as (typeof byInjuryType)[number];
                        return (
                          <ChartTooltipCard
                            title={item.injury}
                            rows={[
                              { label: 'Records', value: String(item.count), highlight: true },
                              {
                                label: 'Avg Recovery',
                                value: `${formatNum(item.avgRecovery, 1)} days`,
                              },
                            ]}
                          />
                        );
                      }}
                    />
                    <Bar dataKey="count" fill={primaryFill} radius={[0, 5, 5, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recovery Duration by Injury Type"
                subtitle="Longest average layoffs (injury categories with at least 2 valid recovery spells)."
              />
              <div className="h-[340px] p-5">
                {recoveryByInjuryType.length === 0 ? (
                  <EmptyState
                    title="Insufficient multi-spell recovery samples"
                    description="Not enough injury categories with ≥2 valid return dates in this slice."
                  />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={recoveryByInjuryType}
                      layout="vertical"
                      margin={{ top: 4, right: 28, left: 10, bottom: 4 }}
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
                        dataKey="injury"
                        width={160}
                        tick={{ fill: isDark ? '#EDF3EE' : '#252D29', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: string) => (v.length > 21 ? `${v.slice(0, 19)}…` : v)}
                      />
                      <Tooltip
                        cursor={{ fill: isDark ? 'rgba(166,199,178,0.06)' : 'rgba(23,61,50,0.04)' }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const item = payload[0].payload as (typeof recoveryByInjuryType)[number];
                          return (
                            <ChartTooltipCard
                              title={item.injury}
                              rows={[
                                {
                                  label: 'Avg Recovery',
                                  value: `${formatNum(item.avgRecovery, 1)} days`,
                                  highlight: true,
                                },
                                { label: 'Total Spells', value: String(item.count) },
                              ]}
                            />
                          );
                        }}
                      />
                      <Bar
                        dataKey="avgRecovery"
                        fill={secondaryFill}
                        radius={[0, 5, 5, 0]}
                        barSize={20}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>

          {/* Season, Month, Club Frequency & Recovery */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader title="Injury Frequency by Season" subtitle="Records per campaign." />
              <div className="h-[250px] p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bySeason} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="season"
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
                        const item = payload[0].payload as (typeof bySeason)[number];
                        return (
                          <ChartTooltipCard
                            title={`Season ${item.season}`}
                            rows={[{ label: 'Injury Records', value: String(item.count), highlight: true }]}
                          />
                        );
                      }}
                    />
                    <Bar dataKey="count" fill={primaryFill} radius={[5, 5, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader title="Injury Frequency by Month" subtitle="Aggregate monthly volume." />
              <div className="h-[250px] p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byMonth} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: tickColor, fontSize: 10 }}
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
                        const item = payload[0].payload as (typeof byMonth)[number];
                        return (
                          <ChartTooltipCard
                            title={item.month}
                            rows={[{ label: 'Injury Records', value: String(item.count), highlight: true }]}
                          />
                        );
                      }}
                    />
                    <Bar dataKey="count" fill={secondaryFill} radius={[4, 4, 0, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Age Distribution of Injured Players"
                subtitle="Records by player age bracket."
              />
              <div className="h-[250px] p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={ageDistribution}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="label"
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
                        const item = payload[0].payload as (typeof ageDistribution)[number];
                        return (
                          <ChartTooltipCard
                            title={`Age ${item.label}`}
                            rows={[{ label: 'Injury Records', value: String(item.count), highlight: true }]}
                          />
                        );
                      }}
                    />
                    <Bar dataKey="count" fill={primaryFill} radius={[5, 5, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Position breakdown + Club recovery + Frequently injured players */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Injury Distribution by Position"
                subtitle="Normalized squad roles ranked by recorded spells."
              />
              <div className="h-[320px] p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={byPosition}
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
                      dataKey="position"
                      width={150}
                      tick={{ fill: isDark ? '#EDF3EE' : '#252D29', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0].payload as (typeof byPosition)[number];
                        return (
                          <ChartTooltipCard
                            title={item.position}
                            rows={[{ label: 'Records', value: String(item.count), highlight: true }]}
                          />
                        );
                      }}
                    />
                    <Bar dataKey="count" fill={secondaryFill} radius={[0, 5, 5, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Club Frequency & Recovery Summary"
                subtitle="Injury volume and mean layoff duration across clubs."
              />
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                      <th className="px-4 py-3">Club</th>
                      <th className="px-4 py-3 text-right">Injuries</th>
                      <th className="px-4 py-3 text-right">Players</th>
                      <th className="px-4 py-3 text-right">Avg Recovery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {clubSummaries.map((c) => (
                      <tr key={c.club} className="hover:bg-[var(--bg-elevated)]">
                        <td className="px-4 py-2.5 font-semibold">{c.club}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{c.totalInjuries}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{c.uniquePlayers}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-[var(--text-secondary)]">
                          {formatNum(c.avgRecoveryDays, 1)} days
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Frequently Injured Players */}
          <Card>
            <CardHeader
              title="Frequently Injured Players"
              subtitle="Players with the highest recorded spell counts in the active filter."
            />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Club(s)</th>
                    <th className="px-4 py-3">Position</th>
                    <th className="px-4 py-3 text-right">Recorded Spells</th>
                    <th className="px-4 py-3 text-right">Total Valid Days</th>
                    <th className="px-4 py-3 text-right">Avg Days / Spell</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {frequentPlayers.map((p) => (
                    <tr key={p.playerName} className="hover:bg-[var(--bg-elevated)]">
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => onInspectPlayer(p.playerName)}
                          className="font-semibold text-[var(--text-primary)] hover:text-[var(--brand-primary)] hover:underline"
                        >
                          {p.playerName}
                        </button>
                      </td>
                      <td className="px-4 py-2.5">{p.clubs}</td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">{p.position}</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-[var(--brand-primary)]">
                        {p.spells}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {p.totalDays !== null ? `${p.totalDays}d` : 'N/A'}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[var(--text-secondary)]">
                        {formatNum(p.avgDays, 1)}d
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};
