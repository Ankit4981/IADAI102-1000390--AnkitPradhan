import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Info } from 'lucide-react';
import { InjuryRecord } from '../types/injury';
import {
  PlayerAggregate,
  aggregateAllPlayers,
  aggregatePlayer,
  formatNum,
  formatSigned,
} from '../utils/analytics';
import { PlayerShowcase } from '../components/visualizations/PlayerShowcase';
import { PlayerPerformanceTimelineChart } from '../components/visualizations/PlayerPerformanceTimelineChart';
import { Card, CardHeader, EmptyState } from '../components/UI';

interface PlayerPerformancePageProps {
  records: InjuryRecord[];
  initialPlayer?: string;
}

export const PlayerPerformancePage: React.FC<PlayerPerformancePageProps> = ({
  records,
  initialPlayer,
}) => {
  const playerNames = useMemo(
    () => Array.from(new Set(records.map((r) => r.playerName))).sort((a, b) => a.localeCompare(b)),
    [records]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<string>(
    () => (initialPlayer && playerNames.includes(initialPlayer) ? initialPlayer : playerNames[0] ?? '')
  );
  const [selectedSeason, setSelectedSeason] = useState<string>('All');
  const [comparePlayerA, setComparePlayerA] = useState<string>(() => playerNames[0] ?? '');
  const [comparePlayerB, setComparePlayerB] = useState<string>(() => playerNames[1] ?? playerNames[0] ?? '');

  useEffect(() => {
    if (initialPlayer && playerNames.includes(initialPlayer)) {
      setSelectedPlayer(initialPlayer);
      setComparePlayerA(initialPlayer);
      setSelectedSeason('All');
    }
  }, [initialPlayer, playerNames]);

  useEffect(() => {
    if (playerNames.length > 0) {
      if (!playerNames.includes(selectedPlayer)) setSelectedPlayer(playerNames[0]);
      if (!playerNames.includes(comparePlayerA)) setComparePlayerA(playerNames[0]);
      if (!playerNames.includes(comparePlayerB)) {
        setComparePlayerB(playerNames[1] ?? playerNames[0]);
      }
    }
  }, [playerNames, selectedPlayer, comparePlayerA, comparePlayerB]);

  const allPlayerAggregates = useMemo(() => aggregateAllPlayers(records), [records]);

  const playerAllSpells = useMemo(
    () => records.filter((r) => r.playerName === selectedPlayer),
    [records, selectedPlayer]
  );

  const availableSeasons = useMemo(
    () => Array.from(new Set(playerAllSpells.map((s) => s.season).filter(Boolean))).sort(),
    [playerAllSpells]
  );

  useEffect(() => {
    if (selectedSeason !== 'All' && !availableSeasons.includes(selectedSeason)) {
      setSelectedSeason('All');
    }
  }, [availableSeasons, selectedSeason]);

  const activeAggregate: PlayerAggregate | null = useMemo(() => {
    const scoped =
      selectedSeason === 'All'
        ? playerAllSpells
        : playerAllSpells.filter((s) => s.season === selectedSeason);
    const list = scoped.length > 0 ? scoped : playerAllSpells;
    if (list.length === 0) return null;
    return aggregatePlayer(selectedPlayer, list);
  }, [playerAllSpells, selectedSeason, selectedPlayer]);

  const aggA = useMemo(() => {
    const spells = records.filter((r) => r.playerName === comparePlayerA);
    return spells.length > 0 ? aggregatePlayer(comparePlayerA, spells) : null;
  }, [records, comparePlayerA]);

  const aggB = useMemo(() => {
    const spells = records.filter((r) => r.playerName === comparePlayerB);
    return spells.length > 0 ? aggregatePlayer(comparePlayerB, spells) : null;
  }, [records, comparePlayerB]);

  if (records.length === 0) {
    return (
      <EmptyState
        title="No player records available"
        description="Broaden your global filters to inspect individual player injury histories and ratings."
      />
    );
  }

  return (
    <div className="space-y-6">
      {activeAggregate && (
        <>
          {/* Option 1 Player Showcase Bento (Hero Bio + Traits Radar + Form Trajectory + Match Pitch Inspector) */}
          <PlayerShowcase
            player={activeAggregate}
            allPlayers={allPlayerAggregates}
            playerNames={playerNames}
            selectedPlayer={selectedPlayer}
            onSelectPlayer={(name) => {
              setSelectedPlayer(name);
              setSelectedSeason('All');
            }}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedSeason={selectedSeason}
            onSelectSeason={setSelectedSeason}
            availableSeasons={availableSeasons}
          />

          <div className="flex items-center gap-2 px-1 text-[11px] text-[var(--text-secondary)]">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#C4A46B]" />
            <span>
              FIFA rating (0–99 attribute index) and match player ratings (0–10 fixture score) are distinct metrics; percentiles and charts reflect only verified records in player_injuries_impact.csv without fabricated values.
            </span>
          </div>

          {/* COMPULSORY VISUALIZATION 2: LINE CHART */}
          <PlayerPerformanceTimelineChart
            records={records}
            selectedPlayer={selectedPlayer}
            onSelectPlayer={setSelectedPlayer}
            badge="Assignment Viz 2"
          />

          {/* Player Injury History Table */}
          <Card>
            <CardHeader
              title={`Injury History — ${activeAggregate.playerName}`}
              subtitle="Chronological spell breakdown with dates, recovery days, match ratings, and team GD shift."
            />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    <th className="px-4 py-3">Season</th>
                    <th className="px-4 py-3">Club</th>
                    <th className="px-4 py-3">Injury</th>
                    <th className="px-4 py-3">Injury Date</th>
                    <th className="px-4 py-3">Return Date</th>
                    <th className="px-4 py-3 text-right">Days</th>
                    <th className="px-4 py-3 text-right">Pre Rating</th>
                    <th className="px-4 py-3 text-right">Post Rating</th>
                    <th className="px-4 py-3 text-right">Rating Δ</th>
                    <th className="px-4 py-3 text-right">Team Drop</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {activeAggregate.spells.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--bg-elevated)]">
                      <td className="px-4 py-3 tabular-nums">{s.season}</td>
                      <td className="px-4 py-3">{s.club}</td>
                      <td className="px-4 py-3 font-medium">
                        {s.injuryCategory}
                        {s.isDuplicate && (
                          <span className="ml-2 rounded bg-[#C4A46B]/15 px-1.5 py-0.5 text-[10px] text-[#C4A46B]">
                            dup
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{s.injuryDateStr}</td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{s.returnDateStr}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {s.recoveryDays !== null ? `${s.recoveryDays}d` : s.dateStatus}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatNum(s.avgRatingBefore, 2)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatNum(s.avgRatingAfter, 2)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        <span
                          className={
                            (s.ratingChange ?? 0) >= 0
                              ? 'text-[var(--brand-primary)]'
                              : 'text-[var(--status-neg)]'
                          }
                        >
                          {formatSigned(s.ratingChange, 2)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#C4A46B]">
                        {formatSigned(s.performanceDropIndex, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Two-Player Head-to-Head Comparison */}
          <Card>
            <CardHeader
              title="Head-to-Head Player Comparison"
              subtitle="Compare any two players across injury records, recovery durations, and pre/post-injury match ratings."
              action={<ArrowLeftRight className="h-4 w-4 text-[var(--text-secondary)]" />}
            />
            <div className="p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    Player A
                  </label>
                  <select
                    aria-label="Compare Player A"
                    value={comparePlayerA}
                    onChange={(e) => setComparePlayerA(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px] font-medium"
                  >
                    {playerNames.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    Player B
                  </label>
                  <select
                    aria-label="Compare Player B"
                    value={comparePlayerB}
                    onChange={(e) => setComparePlayerB(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px] font-medium"
                  >
                    {playerNames.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {aggA && aggB && (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                        <th className="px-4 py-3">Metric</th>
                        <th className="px-4 py-3 text-right">{aggA.playerName}</th>
                        <th className="px-4 py-3 text-right">{aggB.playerName}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">Club(s)</td>
                        <td className="px-4 py-2.5 text-right font-medium">
                          {aggA.clubs.join(', ')}
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium">
                          {aggB.clubs.join(', ')}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">Position</td>
                        <td className="px-4 py-2.5 text-right">{aggA.position}</td>
                        <td className="px-4 py-2.5 text-right">{aggB.position}</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          FIFA Rating (Latest)
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {aggA.latestFifaRating ?? 'N/A'}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {aggB.latestFifaRating ?? 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">Injury Records</td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                          {aggA.spells.length}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                          {aggB.spells.length}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          Avg Recovery Duration
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {aggA.avgRecoveryDays !== null
                            ? `${aggA.avgRecoveryDays.toFixed(1)} days`
                            : 'N/A'}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {aggB.avgRecoveryDays !== null
                            ? `${aggB.avgRecoveryDays.toFixed(1)} days`
                            : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          Avg Pre-Injury Rating
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {formatNum(aggA.avgRatingBefore, 2)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {formatNum(aggB.avgRatingBefore, 2)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          Avg Post-Recovery Rating
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {formatNum(aggA.avgRatingAfter, 2)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {formatNum(aggB.avgRatingAfter, 2)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          Rating Improvement
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-[var(--brand-primary)]">
                          {formatSigned(aggA.ratingDelta, 2)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-[var(--brand-primary)]">
                          {formatSigned(aggB.ratingDelta, 2)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  );
};
