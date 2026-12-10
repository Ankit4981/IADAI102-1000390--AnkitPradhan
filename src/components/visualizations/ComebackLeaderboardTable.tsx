import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Search } from 'lucide-react';
import { ComebackEntry, InjuryRecord } from '../../types/injury';
import { computeComebackLeaderboard, formatSigned } from '../../utils/analytics';
import { Card, CardHeader, EmptyState } from '../UI';

interface ComebackLeaderboardTableProps {
  records: InjuryRecord[];
  onInspectPlayer?: (playerName: string) => void;
  badge?: string;
}

type SortKey =
  | 'rank'
  | 'playerName'
  | 'club'
  | 'recoveryDays'
  | 'avgRatingBefore'
  | 'avgRatingAfter'
  | 'ratingChange';

export const ComebackLeaderboardTable: React.FC<ComebackLeaderboardTableProps> = ({
  records,
  onInspectPlayer,
  badge,
}) => {
  const [search, setSearch] = useState('');
  const [clubFilter, setClubFilter] = useState('All');
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortAsc, setSortAsc] = useState(true);

  const allEntries = useMemo(() => computeComebackLeaderboard(records), [records]);

  const clubs = useMemo(
    () => Array.from(new Set(allEntries.map((e) => e.club))).sort(),
    [allEntries]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allEntries.filter((e) => {
      if (clubFilter !== 'All' && e.club !== clubFilter) return false;
      if (q) {
        return (
          e.playerName.toLowerCase().includes(q) ||
          e.club.toLowerCase().includes(q) ||
          e.injuryCategory.toLowerCase().includes(q) ||
          e.position.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'rank':
          cmp = a.rank - b.rank;
          break;
        case 'playerName':
          cmp = a.playerName.localeCompare(b.playerName);
          break;
        case 'club':
          cmp = a.club.localeCompare(b.club);
          break;
        case 'recoveryDays':
          cmp = (a.recoveryDays ?? -1) - (b.recoveryDays ?? -1);
          break;
        case 'avgRatingBefore':
          cmp = a.avgRatingBefore - b.avgRatingBefore;
          break;
        case 'avgRatingAfter':
          cmp = a.avgRatingAfter - b.avgRatingAfter;
          break;
        case 'ratingChange':
          cmp = a.ratingChange - b.ratingChange;
          break;
      }
      return sortAsc ? cmp : -cmp;
    });

    return sorted;
  }, [allEntries, search, clubFilter, sortKey, sortAsc]);

  const excludedCount = records.length - allEntries.length;

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'rank' || key === 'playerName' || key === 'club');
    }
  };

  const renderSortHeader = (label: string, key: SortKey, alignRight = false) => (
    <th
      className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)] ${
        alignRight ? 'text-right' : 'text-left'
      }`}
    >
      <button
        type="button"
        onClick={() => handleSort(key)}
        className={`inline-flex items-center gap-1 hover:text-[var(--text-primary)] ${
          alignRight ? 'flex-row-reverse' : ''
        }`}
      >
        <span>{label}</span>
        <ArrowDownUp className="h-3 w-3 opacity-60" />
      </button>
    </th>
  );

  return (
    <Card>
      <CardHeader
        title="Comeback Players Ranked by Rating Improvement"
        subtitle={`Ranked by post-recovery match rating delta across ${allEntries.length} qualified spells (${excludedCount} excluded for insufficient pre/post ratings).`}
        badge={badge}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search player, club, injury…"
                className="h-8 w-48 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] pl-8 pr-2.5 text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>
            <select
              aria-label="Filter comeback leaderboard by club"
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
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

      <div className="p-0">
        {filteredAndSorted.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No matching comeback records"
              description="No players with both valid pre-injury and post-recovery match ratings match your search or filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  {renderSortHeader('Rank', 'rank')}
                  {renderSortHeader('Player', 'playerName')}
                  {renderSortHeader('Club', 'club')}
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    Position
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    Injury Category
                  </th>
                  {renderSortHeader('Recovery', 'recoveryDays', true)}
                  {renderSortHeader('Pre Rating', 'avgRatingBefore', true)}
                  {renderSortHeader('Post Rating', 'avgRatingAfter', true)}
                  {renderSortHeader('Change', 'ratingChange', true)}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredAndSorted.map((entry: ComebackEntry) => {
                  const isTopThree = entry.rank <= 3;
                  return (
                    <tr
                      key={entry.recordId}
                      className={`transition-colors hover:bg-[var(--bg-elevated)] ${
                        isTopThree ? 'bg-[#C4A46B]/[0.05]' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        <span
                          className={`inline-flex h-6 min-w-[26px] items-center justify-center rounded-md px-1.5 text-[12px] ${
                            isTopThree
                              ? 'border border-[#C4A46B]/50 bg-[#C4A46B]/15 text-[#C4A46B]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {onInspectPlayer ? (
                          <button
                            type="button"
                            onClick={() => onInspectPlayer(entry.playerName)}
                            className="font-semibold text-[var(--text-primary)] hover:text-[var(--brand-primary)] hover:underline"
                          >
                            {entry.playerName}
                          </button>
                        ) : (
                          <span className="font-semibold text-[var(--text-primary)]">
                            {entry.playerName}
                          </span>
                        )}
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {entry.season}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-primary)]">{entry.club}</td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{entry.position}</td>
                      <td className="px-4 py-3 text-[var(--text-primary)]">
                        {entry.injuryCategory}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[var(--text-secondary)]">
                        {entry.recoveryDays !== null ? `${entry.recoveryDays}d` : 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-[var(--text-primary)]">
                        {entry.avgRatingBefore.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-[var(--text-primary)]">
                        {entry.avgRatingAfter.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[12px] ${
                            entry.ratingChange > 0
                              ? 'bg-[#173D32]/10 text-[#173D32] dark:bg-[#A6C7B2]/15 dark:text-[#A6C7B2]'
                              : entry.ratingChange < 0
                              ? 'bg-[#9E4742]/10 text-[var(--status-neg)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {formatSigned(entry.ratingChange, 2)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
};
