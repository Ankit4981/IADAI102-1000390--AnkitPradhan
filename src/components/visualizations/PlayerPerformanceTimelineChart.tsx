import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { InjuryRecord } from '../../types/injury';
import { formatSigned } from '../../utils/analytics';
import { Card, CardHeader, ChartTooltipCard, EmptyState } from '../UI';

interface PlayerPerformanceTimelineChartProps {
  records: InjuryRecord[];
  selectedPlayer?: string;
  onSelectPlayer?: (playerName: string) => void;
  badge?: string;
}

interface TimelinePoint {
  label: string;
  phase: 'Before Injury' | 'After Recovery';
  rating: number;
  opposition: string;
  result: string;
  gd: number | null;
  wasSub: boolean;
  spellInfo: string;
}

export const PlayerPerformanceTimelineChart: React.FC<
  PlayerPerformanceTimelineChartProps
> = ({ records, selectedPlayer: controlledPlayer, onSelectPlayer, badge }) => {
  const { resolvedTheme } = useTheme();

  const availablePlayers = useMemo(() => {
    const withRatings = new Set<string>();
    const all = new Set<string>();
    for (const r of records) {
      all.add(r.playerName);
      if (r.avgRatingBefore !== null || r.avgRatingAfter !== null) {
        withRatings.add(r.playerName);
      }
    }
    const list = Array.from(withRatings.size > 0 ? withRatings : all).sort((a, b) =>
      a.localeCompare(b)
    );
    return list;
  }, [records]);

  const [internalPlayer, setInternalPlayer] = useState<string>(
    () => availablePlayers[0] ?? ''
  );

  const activePlayer =
    controlledPlayer && availablePlayers.includes(controlledPlayer)
      ? controlledPlayer
      : availablePlayers.includes(internalPlayer)
      ? internalPlayer
      : availablePlayers[0] ?? '';

  useEffect(() => {
    if (!controlledPlayer && availablePlayers.length > 0 && !availablePlayers.includes(internalPlayer)) {
      setInternalPlayer(availablePlayers[0]);
    }
  }, [availablePlayers, controlledPlayer, internalPlayer]);

  const playerSpells = useMemo(() => {
    return records
      .filter((r) => r.playerName === activePlayer)
      .sort((a, b) => (a.injuryDate?.getTime() ?? 0) - (b.injuryDate?.getTime() ?? 0));
  }, [records, activePlayer]);

  const [selectedSpellId, setSelectedSpellId] = useState<string>('first-complete');

  useEffect(() => {
    setSelectedSpellId('first-complete');
  }, [activePlayer]);

  const activeSpell = useMemo(() => {
    if (playerSpells.length === 0) return null;
    if (selectedSpellId !== 'first-complete') {
      const found = playerSpells.find((s) => s.id === selectedSpellId);
      if (found) return found;
    }
    return (
      playerSpells.find((s) => s.hasSufficientRatings) ??
      playerSpells[0]
    );
  }, [playerSpells, selectedSpellId]);

  const points: TimelinePoint[] = useMemo(() => {
    if (!activeSpell) return [];
    const list: TimelinePoint[] = [];

    activeSpell.beforeMatches.forEach((m, idx) => {
      if (m.rating !== null) {
        list.push({
          label: `Pre M${idx + 1}`,
          phase: 'Before Injury',
          rating: m.rating,
          opposition: m.opposition ?? 'Unknown',
          result: m.result ? m.result.toUpperCase() : 'N/A',
          gd: m.gd,
          wasSub: m.wasSub,
          spellInfo: `${activeSpell.injuryCategory} (${activeSpell.injuryDateStr})`,
        });
      }
    });

    activeSpell.afterMatches.forEach((m, idx) => {
      if (m.rating !== null) {
        list.push({
          label: `Post M${idx + 1}`,
          phase: 'After Recovery',
          rating: m.rating,
          opposition: m.opposition ?? 'Unknown',
          result: m.result ? m.result.toUpperCase() : 'N/A',
          gd: m.gd,
          wasSub: m.wasSub,
          spellInfo: `Returned ${activeSpell.returnDateStr}`,
        });
      }
    });

    return list;
  }, [activeSpell]);

  const isDark = resolvedTheme === 'dark';
  const gridColor = isDark ? '#2B3931' : '#E3E9E3';
  const tickColor = isDark ? '#9EADA3' : '#78847D';
  const lineColor = isDark ? '#A6C7B2' : '#173D32';
  const goldColor = '#C4A46B';

  const handlePlayerChange = (val: string) => {
    setSelectedSpellId('first-complete');
    if (onSelectPlayer) onSelectPlayer(val);
    else setInternalPlayer(val);
  };

  return (
    <Card>
      <CardHeader
        title="Player Performance Timeline Before and After Injury"
        subtitle="Match-by-match player rating progression across sampled pre-injury and post-recovery fixtures."
        badge={badge}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select player for timeline"
              value={activePlayer}
              onChange={(e) => handlePlayerChange(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12px] font-medium text-[var(--text-primary)]"
            >
              {availablePlayers.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            {playerSpells.length > 1 && (
              <select
                aria-label="Select injury spell"
                value={activeSpell?.id ?? ''}
                onChange={(e) => setSelectedSpellId(e.target.value)}
                className="h-8 max-w-[230px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12px] text-[var(--text-primary)]"
              >
                {playerSpells.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.season} · {sp.injuryCategory} ({sp.injuryDateStr})
                  </option>
                ))}
              </select>
            )}
          </div>
        }
      />

      <div className="p-5">
        {!activeSpell || points.length === 0 ? (
          <EmptyState
            title="Insufficient match ratings for this spell"
            description="Select another injury spell or player to inspect pre-injury and post-recovery match ratings."
          />
        ) : (
          <>
            {/* Summary strip */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[12px]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <span>
                  <span className="text-[var(--text-secondary)]">Spell: </span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {activeSpell.injuryCategory}
                  </span>
                </span>
                <span>
                  <span className="text-[var(--text-secondary)]">Club: </span>
                  <span className="font-medium text-[var(--text-primary)]">{activeSpell.club}</span>
                </span>
                <span>
                  <span className="text-[var(--text-secondary)]">Layoff: </span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {activeSpell.recoveryDays !== null
                      ? `${activeSpell.recoveryDays} days`
                      : activeSpell.returnDateStr}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-4 tabular-nums">
                <span>
                  <span className="text-[var(--text-secondary)]">Pre Avg: </span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {activeSpell.avgRatingBefore?.toFixed(2) ?? 'N/A'}
                  </span>
                </span>
                <span>
                  <span className="text-[var(--text-secondary)]">Post Avg: </span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {activeSpell.avgRatingAfter?.toFixed(2) ?? 'N/A'}
                  </span>
                </span>
                <span>
                  <span className="text-[var(--text-secondary)]">Change: </span>
                  <span
                    className={`font-semibold ${
                      (activeSpell.ratingChange ?? 0) >= 0
                        ? 'text-[var(--brand-primary)]'
                        : 'text-[var(--status-neg)]'
                    }`}
                  >
                    {formatSigned(activeSpell.ratingChange, 2)}
                  </span>
                </span>
              </div>
            </div>

            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={points}
                  margin={{ top: 14, right: 24, left: 0, bottom: 8 }}
                >
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[3.5, 10]}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                    label={{
                      value: 'Match Rating',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fill: tickColor, fontSize: 11 },
                    }}
                  />
                  {activeSpell.avgRatingBefore !== null && (
                    <ReferenceLine
                      y={activeSpell.avgRatingBefore}
                      stroke={tickColor}
                      strokeDasharray="4 4"
                      label={{
                        value: `Pre Avg ${activeSpell.avgRatingBefore.toFixed(2)}`,
                        position: 'insideTopLeft',
                        fill: tickColor,
                        fontSize: 10,
                      }}
                    />
                  )}
                  {activeSpell.avgRatingAfter !== null && (
                    <ReferenceLine
                      y={activeSpell.avgRatingAfter}
                      stroke={goldColor}
                      strokeDasharray="4 4"
                      label={{
                        value: `Post Avg ${activeSpell.avgRatingAfter.toFixed(2)}`,
                        position: 'insideBottomRight',
                        fill: goldColor,
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as TimelinePoint;
                      return (
                        <ChartTooltipCard
                          title={`${pt.label} · ${pt.phase}`}
                          rows={[
                            {
                              label: 'Match Rating',
                              value: `${pt.rating.toFixed(1)}${pt.wasSub ? ' (Sub)' : ''}`,
                              highlight: true,
                            },
                            { label: 'Opposition', value: pt.opposition },
                            {
                              label: 'Result / GD',
                              value: `${pt.result} (${pt.gd !== null ? (pt.gd > 0 ? `+${pt.gd}` : pt.gd) : 'N/A'})`,
                            },
                            { label: 'Context', value: pt.spellInfo },
                          ]}
                        />
                      );
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rating"
                    stroke={lineColor}
                    strokeWidth={2.5}
                    dot={(props) => {
                      const { cx, cy, payload } = props as {
                        cx: number;
                        cy: number;
                        payload: TimelinePoint;
                      };
                      const fill =
                        payload.phase === 'Before Injury'
                          ? isDark
                            ? '#779A86'
                            : '#8FA99A'
                          : goldColor;
                      return (
                        <circle
                          key={`${payload.label}-${cx}`}
                          cx={cx}
                          cy={cy}
                          r={5.5}
                          fill={fill}
                          stroke={isDark ? '#19231F' : '#FFFFFF'}
                          strokeWidth={2}
                        />
                      );
                    }}
                    activeDot={{ r: 7, fill: lineColor }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8FA99A] dark:bg-[#779A86]" />
                Pre-Injury Matches
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C4A46B]" />
                Post-Recovery Matches
              </span>
              <span>Note: (S) denotes substitute appearance; zero/malformed ratings excluded.</span>
            </div>
          </>
        )}
      </div>
    </Card>
  );
};
