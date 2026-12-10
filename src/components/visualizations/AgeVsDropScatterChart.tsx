import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { InjuryRecord } from '../../types/injury';
import { Card, CardHeader, ChartTooltipCard, EmptyState } from '../UI';

interface AgeVsDropScatterChartProps {
  records: InjuryRecord[];
  badge?: string;
}

export const AgeVsDropScatterChart: React.FC<AgeVsDropScatterChartProps> = ({
  records,
  badge,
}) => {
  const { resolvedTheme } = useTheme();
  const [highlightClub, setHighlightClub] = useState<string>('All');

  const clubs = useMemo(
    () => Array.from(new Set(records.map((r) => r.club))).sort(),
    [records]
  );

  const scatterPoints = useMemo(() => {
    return records
      .filter((r) => r.age !== null && r.performanceDropIndex !== null)
      .filter((r) => highlightClub === 'All' || r.club === highlightClub)
      .map((r, i) => ({
        id: r.id,
        // Micro horizontal jitter (<= 0.18) purely for visual separation of identical integer ages while preserving exact age in tooltip
        agePlot: r.age! + ((i % 5) - 2) * 0.06,
        age: r.age!,
        dropIndex: Number(r.performanceDropIndex!.toFixed(2)),
        playerName: r.playerName,
        club: r.club,
        injuryCategory: r.injuryCategory,
        season: r.season,
        recoveryDays: r.recoveryDays,
      }));
  }, [records, highlightClub]);

  const correlationSummary = useMemo(() => {
    if (scatterPoints.length < 3) return null;
    const n = scatterPoints.length;
    const meanX = scatterPoints.reduce((s, p) => s + p.age, 0) / n;
    const meanY = scatterPoints.reduce((s, p) => s + p.dropIndex, 0) / n;
    let num = 0;
    let denX = 0;
    let denY = 0;
    for (const p of scatterPoints) {
      const dx = p.age - meanX;
      const dy = p.dropIndex - meanY;
      num += dx * dy;
      denX += dx * dx;
      denY += dy * dy;
    }
    const r = denX > 0 && denY > 0 ? num / Math.sqrt(denX * denY) : 0;
    return { r, n };
  }, [scatterPoints]);

  const isDark = resolvedTheme === 'dark';
  const gridColor = isDark ? '#2B3931' : '#E3E9E3';
  const tickColor = isDark ? '#9EADA3' : '#78847D';
  const pointColor = isDark ? '#A6C7B2' : '#173D32';

  return (
    <Card>
      <CardHeader
        title="Player Age vs Performance Drop Index"
        subtitle="Each point represents an injury spell with valid age and goal difference samples before and during absence."
        badge={badge}
        action={
          <div className="flex items-center gap-2">
            {correlationSummary && (
              <span className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] tabular-nums sm:inline-block">
                Pearson r = {correlationSummary.r.toFixed(3)} (n={correlationSummary.n})
              </span>
            )}
            <select
              aria-label="Filter scatter plot by club"
              value={highlightClub}
              onChange={(e) => setHighlightClub(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12px] font-medium text-[var(--text-primary)]"
            >
              <option value="All">All Clubs</option>
              {clubs.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <div className="p-5">
        {scatterPoints.length === 0 ? (
          <EmptyState
            title="No scatter points available"
            description="No records in the current filter contain both player age and valid Performance Drop Index."
          />
        ) : (
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 20, left: 4, bottom: 16 }}>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="agePlot"
                  name="Age"
                  domain={['dataMin - 1', 'dataMax + 1']}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                  tickFormatter={(v: number) => `${Math.round(v)}`}
                  label={{
                    value: 'Player Age (years)',
                    position: 'insideBottom',
                    offset: -8,
                    style: { fill: tickColor, fontSize: 11 },
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="dropIndex"
                  name="Drop Index"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                  label={{
                    value: 'Performance Drop Index',
                    angle: -90,
                    position: 'insideLeft',
                    style: { fill: tickColor, fontSize: 11 },
                  }}
                />
                <ZAxis range={[48, 48]} />
                <ReferenceLine y={0} stroke="#C4A46B" strokeDasharray="4 4" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: tickColor }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as (typeof scatterPoints)[number];
                    return (
                      <ChartTooltipCard
                        title={pt.playerName}
                        rows={[
                          { label: 'Club', value: pt.club },
                          { label: 'Age', value: `${pt.age} yrs` },
                          { label: 'Injury Type', value: pt.injuryCategory },
                          { label: 'Season', value: pt.season },
                          {
                            label: 'Perf Drop Index',
                            value: `${pt.dropIndex > 0 ? '+' : ''}${pt.dropIndex.toFixed(2)} GD`,
                            highlight: true,
                          },
                          {
                            label: 'Recovery',
                            value:
                              pt.recoveryDays !== null ? `${pt.recoveryDays} days` : 'N/A',
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Scatter
                  name="Injury Spells"
                  data={scatterPoints}
                  fill={pointColor}
                  fillOpacity={0.72}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Card>
  );
};
