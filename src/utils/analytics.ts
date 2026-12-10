import {
  AutoInsight,
  ComebackEntry,
  GlobalFilters,
  InjuryRecord,
} from '../types/injury';
import { MONTHS_SHORT } from './dataProcessor';

export function meanStrict(values: Array<number | null | undefined>): number | null {
  const valid = values.filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

export function applyGlobalFilters(
  records: InjuryRecord[],
  filters: GlobalFilters
): InjuryRecord[] {
  const fromTs = filters.dateFrom ? Date.parse(filters.dateFrom) : null;
  const toTs = filters.dateTo ? Date.parse(filters.dateTo) : null;

  return records.filter((r) => {
    if (filters.excludeDuplicates && r.isDuplicate) return false;
    if (filters.season !== 'All' && r.season !== filters.season) return false;
    if (filters.club !== 'All' && r.club !== filters.club) return false;
    if (filters.player !== 'All' && r.playerName !== filters.player) return false;
    if (filters.injuryCategory !== 'All' && r.injuryCategory !== filters.injuryCategory)
      return false;
    if (filters.position !== 'All' && r.position !== filters.position) return false;

    if (r.age !== null) {
      if (r.age < filters.ageRange[0] || r.age > filters.ageRange[1]) return false;
    }

    if (fromTs !== null && !Number.isNaN(fromTs)) {
      if (!r.injuryDate || r.injuryDate.getTime() < fromTs) return false;
    }
    if (toTs !== null && !Number.isNaN(toTs)) {
      if (!r.injuryDate || r.injuryDate.getTime() > toTs) return false;
    }

    return true;
  });
}

export interface OverviewKPIs {
  totalRecords: number;
  uniquePlayers: number;
  clubsAnalysed: number;
  avgRecoveryDays: number | null;
  avgPerformanceDrop: number | null;
  avgRatingChange: number | null;
  recoverySampleCount: number;
  perfDropSampleCount: number;
  ratingChangeSampleCount: number;
}

export function computeOverviewKPIs(records: InjuryRecord[]): OverviewKPIs {
  const recoveryVals = records.map((r) => r.recoveryDays);
  const dropVals = records.map((r) => r.performanceDropIndex);
  const ratingVals = records.map((r) => r.ratingChange);

  return {
    totalRecords: records.length,
    uniquePlayers: new Set(records.map((r) => r.playerName)).size,
    clubsAnalysed: new Set(records.map((r) => r.club)).size,
    avgRecoveryDays: meanStrict(recoveryVals),
    avgPerformanceDrop: meanStrict(dropVals),
    avgRatingChange: meanStrict(ratingVals),
    recoverySampleCount: recoveryVals.filter((v) => v !== null).length,
    perfDropSampleCount: dropVals.filter((v) => v !== null).length,
    ratingChangeSampleCount: ratingVals.filter((v) => v !== null).length,
  };
}

export interface CategoryDropItem {
  injuryCategory: string;
  avgDrop: number;
  avgGDBefore: number;
  avgGDMissed: number;
  count: number;
  avgRecoveryDays: number | null;
}

export function computeTopInjuryPerformanceDrops(
  records: InjuryRecord[],
  limit = 10,
  minRecords = 1
): CategoryDropItem[] {
  const grouped = new Map<string, InjuryRecord[]>();
  for (const r of records) {
    if (r.performanceDropIndex === null) continue;
    const arr = grouped.get(r.injuryCategory) ?? [];
    arr.push(r);
    grouped.set(r.injuryCategory, arr);
  }

  const items: CategoryDropItem[] = [];
  for (const [injuryCategory, group] of grouped.entries()) {
    if (group.length < minRecords) continue;
    const avgDrop = meanStrict(group.map((g) => g.performanceDropIndex));
    const avgGDBefore = meanStrict(group.map((g) => g.avgGDBefore));
    const avgGDMissed = meanStrict(group.map((g) => g.avgGDMissed));
    const avgRecoveryDays = meanStrict(group.map((g) => g.recoveryDays));
    if (avgDrop === null || avgGDBefore === null || avgGDMissed === null) continue;

    items.push({
      injuryCategory,
      avgDrop,
      avgGDBefore,
      avgGDMissed,
      count: group.length,
      avgRecoveryDays,
    });
  }

  return items
    .sort((a, b) => b.avgDrop - a.avgDrop || b.count - a.count)
    .slice(0, limit);
}

export interface HeatmapCell {
  club: string;
  month: string;
  monthIndex: number;
  count: number;
  clubSharePct: number;
  topInjury: string | null;
}

export function computeClubMonthHeatmap(records: InjuryRecord[]): {
  clubs: string[];
  months: string[];
  cells: HeatmapCell[];
  maxCount: number;
} {
  const clubTotals = new Map<string, number>();
  const cellGroups = new Map<string, InjuryRecord[]>();

  for (const r of records) {
    clubTotals.set(r.club, (clubTotals.get(r.club) ?? 0) + 1);
    if (r.injuryMonthIndex === null) continue;
    const key = `${r.club}||${r.injuryMonthIndex}`;
    const arr = cellGroups.get(key) ?? [];
    arr.push(r);
    cellGroups.set(key, arr);
  }

  const clubs = Array.from(clubTotals.keys()).sort((a, b) => a.localeCompare(b));
  const cells: HeatmapCell[] = [];
  let maxCount = 0;

  for (const club of clubs) {
    const clubTotal = clubTotals.get(club) ?? 0;
    for (let m = 0; m < 12; m += 1) {
      const group = cellGroups.get(`${club}||${m}`) ?? [];
      const count = group.length;
      if (count > maxCount) maxCount = count;

      let topInjury: string | null = null;
      if (count > 0) {
        const injCounts = new Map<string, number>();
        for (const item of group) {
          injCounts.set(
            item.injuryCategory,
            (injCounts.get(item.injuryCategory) ?? 0) + 1
          );
        }
        topInjury = Array.from(injCounts.entries()).sort((a, b) => b[1] - a[1])[0][0];
      }

      cells.push({
        club,
        month: MONTHS_SHORT[m],
        monthIndex: m,
        count,
        clubSharePct: clubTotal > 0 ? (count / clubTotal) * 100 : 0,
        topInjury,
      });
    }
  }

  return {
    clubs,
    months: MONTHS_SHORT,
    cells,
    maxCount,
  };
}

export interface ClubSummaryMetrics {
  club: string;
  totalInjuries: number;
  uniquePlayers: number;
  avgRecoveryDays: number | null;
  avgGDBefore: number | null;
  avgGDMissed: number | null;
  avgGDAfter: number | null;
  avgPerfDrop: number | null;
  avgRatingBefore: number | null;
  avgRatingAfter: number | null;
  avgRatingChange: number | null;
  missedWins: number;
  missedDraws: number;
  missedLosses: number;
  missedWinRatePct: number | null;
}

export function computeClubSummaries(records: InjuryRecord[]): ClubSummaryMetrics[] {
  const byClub = new Map<string, InjuryRecord[]>();
  for (const r of records) {
    const arr = byClub.get(r.club) ?? [];
    arr.push(r);
    byClub.set(r.club, arr);
  }

  const summaries: ClubSummaryMetrics[] = [];
  for (const [club, group] of byClub.entries()) {
    const missedWins = group.reduce((s, r) => s + r.missedWins, 0);
    const missedDraws = group.reduce((s, r) => s + r.missedDraws, 0);
    const missedLosses = group.reduce((s, r) => s + r.missedLosses, 0);
    const totalMissed = missedWins + missedDraws + missedLosses;

    summaries.push({
      club,
      totalInjuries: group.length,
      uniquePlayers: new Set(group.map((r) => r.playerName)).size,
      avgRecoveryDays: meanStrict(group.map((r) => r.recoveryDays)),
      avgGDBefore: meanStrict(group.map((r) => r.avgGDBefore)),
      avgGDMissed: meanStrict(group.map((r) => r.avgGDMissed)),
      avgGDAfter: meanStrict(group.map((r) => r.avgGDAfter)),
      avgPerfDrop: meanStrict(group.map((r) => r.performanceDropIndex)),
      avgRatingBefore: meanStrict(group.map((r) => r.avgRatingBefore)),
      avgRatingAfter: meanStrict(group.map((r) => r.avgRatingAfter)),
      avgRatingChange: meanStrict(group.map((r) => r.ratingChange)),
      missedWins,
      missedDraws,
      missedLosses,
      missedWinRatePct: totalMissed > 0 ? (missedWins / totalMissed) * 100 : null,
    });
  }

  return summaries.sort((a, b) => b.totalInjuries - a.totalInjuries);
}

export function computeComebackLeaderboard(records: InjuryRecord[]): ComebackEntry[] {
  const eligible = records.filter((r) => r.hasSufficientRatings && r.ratingChange !== null);

  const sorted = [...eligible].sort((a, b) => {
    const diff = (b.ratingChange ?? 0) - (a.ratingChange ?? 0);
    if (Math.abs(diff) > 1e-9) return diff;
    return (b.avgRatingAfter ?? 0) - (a.avgRatingAfter ?? 0);
  });

  return sorted.map((r, index) => ({
    rank: index + 1,
    recordId: r.id,
    playerName: r.playerName,
    club: r.club,
    position: r.position,
    age: r.age,
    season: r.season,
    injuryCategory: r.injuryCategory,
    recoveryDays: r.recoveryDays,
    avgRatingBefore: r.avgRatingBefore!,
    avgRatingAfter: r.avgRatingAfter!,
    ratingChange: r.ratingChange!,
    matchesBeforeCount: r.beforeMatches.filter((m) => m.rating !== null).length,
    matchesAfterCount: r.afterMatches.filter((m) => m.rating !== null).length,
  }));
}

export function generateAutoInsights(records: InjuryRecord[]): AutoInsight[] {
  if (records.length === 0) return [];
  const insights: AutoInsight[] = [];

  // 1. Highest injury frequency club
  const clubCounts = new Map<string, number>();
  for (const r of records) {
    clubCounts.set(r.club, (clubCounts.get(r.club) ?? 0) + 1);
  }
  const topClub = Array.from(clubCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topClub) {
    const share = ((topClub[1] / records.length) * 100).toFixed(1);
    insights.push({
      id: 'insight-club-freq',
      category: 'Club Frequency',
      headline: `${topClub[0]} recorded the highest injury volume`,
      detail: `${topClub[0]} accounts for ${topClub[1]} of ${records.length} filtered injury records (${share}%).`,
      metricValue: `${topClub[1]} records`,
    });
  }

  // 2. Most common injury type
  const injCounts = new Map<string, number>();
  for (const r of records) {
    injCounts.set(r.injuryCategory, (injCounts.get(r.injuryCategory) ?? 0) + 1);
  }
  const topInjury = Array.from(injCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topInjury) {
    const share = ((topInjury[1] / records.length) * 100).toFixed(1);
    insights.push({
      id: 'insight-common-injury',
      category: 'Injury Pattern',
      headline: `${topInjury[0]} is the most prevalent diagnosis`,
      detail: `Appears ${topInjury[1]} times (${share}% of filtered spells) across the analysed squads.`,
      metricValue: `${topInjury[1]} spells`,
    });
  }

  // 3. Longest average recovery duration (injury type with n >= 2 if available)
  const recoveryByInj = new Map<string, number[]>();
  for (const r of records) {
    if (r.recoveryDays === null) continue;
    const arr = recoveryByInj.get(r.injuryCategory) ?? [];
    arr.push(r.recoveryDays);
    recoveryByInj.set(r.injuryCategory, arr);
  }
  const recEntries = Array.from(recoveryByInj.entries()).map(([cat, vals]) => ({
    cat,
    avg: vals.reduce((a, b) => a + b, 0) / vals.length,
    n: vals.length,
  }));
  const multiRec = recEntries.filter((e) => e.n >= 2);
  const longestRec = (multiRec.length > 0 ? multiRec : recEntries).sort(
    (a, b) => b.avg - a.avg
  )[0];
  if (longestRec) {
    insights.push({
      id: 'insight-longest-recovery',
      category: 'Recovery Duration',
      headline: `${longestRec.cat} shows the longest average layoff`,
      detail: `Averaging ${longestRec.avg.toFixed(1)} days across ${longestRec.n} spell${longestRec.n > 1 ? 's' : ''} with valid return dates.`,
      metricValue: `${longestRec.avg.toFixed(1)} days`,
    });
  }

  // 4. Strongest comeback
  const leaderboard = computeComebackLeaderboard(records);
  const bestComeback = leaderboard[0];
  if (bestComeback) {
    insights.push({
      id: 'insight-strongest-comeback',
      category: 'Comeback Form',
      headline: `${bestComeback.playerName} posted the largest rating rebound`,
      detail: `Improved by +${bestComeback.ratingChange.toFixed(2)} (${bestComeback.avgRatingBefore.toFixed(2)} → ${bestComeback.avgRatingAfter.toFixed(2)}) for ${bestComeback.club} after ${bestComeback.injuryCategory}.`,
      metricValue: `+${bestComeback.ratingChange.toFixed(2)}`,
    });
  }

  // 5. Highest injury frequency month
  const monthCounts = new Map<string, number>();
  for (const r of records) {
    if (!r.injuryMonth) continue;
    monthCounts.set(r.injuryMonth, (monthCounts.get(r.injuryMonth) ?? 0) + 1);
  }
  const peakMonth = Array.from(monthCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  if (peakMonth) {
    insights.push({
      id: 'insight-peak-month',
      category: 'Seasonality',
      headline: `${peakMonth[0]} is the peak month for recorded injuries`,
      detail: `${peakMonth[1]} injury spells began in ${peakMonth[0]} within the current filter selection.`,
      metricValue: `${peakMonth[1]} in ${peakMonth[0]}`,
    });
  }

  // 6. Largest average performance decline (by club)
  const clubSummaries = computeClubSummaries(records).filter((c) => c.avgPerfDrop !== null);
  const worstDropClub = [...clubSummaries].sort(
    (a, b) => (b.avgPerfDrop ?? -Infinity) - (a.avgPerfDrop ?? -Infinity)
  )[0];
  if (worstDropClub && worstDropClub.avgPerfDrop !== null) {
    const sign = worstDropClub.avgPerfDrop >= 0 ? '+' : '';
    insights.push({
      id: 'insight-perf-drop',
      category: 'Team Impact',
      headline: `${worstDropClub.club} shows the steepest average GD drop during absences`,
      detail: `Pre-injury GD (${worstDropClub.avgGDBefore?.toFixed(2) ?? 'N/A'}) vs absence GD (${worstDropClub.avgGDMissed?.toFixed(2) ?? 'N/A'}) yields a Drop Index of ${sign}${worstDropClub.avgPerfDrop.toFixed(2)}.`,
      metricValue: `${sign}${worstDropClub.avgPerfDrop.toFixed(2)} GD`,
    });
  }

  return insights;
}

export function formatSigned(val: number | null, decimals = 2): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  const fixed = val.toFixed(decimals);
  return val > 0 ? `+${fixed}` : fixed;
}

export function formatNum(val: number | null, decimals = 1): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return val.toFixed(decimals);
}

export interface PlayerAggregate {
  playerName: string;
  latestClub: string;
  clubs: string[];
  position: string;
  latestAge: number | null;
  latestFifaRating: number | null;
  seasons: string[];
  spells: InjuryRecord[];
  totalRecoveryDays: number | null;
  avgRecoveryDays: number | null;
  avgRatingBefore: number | null;
  avgRatingAfter: number | null;
  ratingDelta: number | null;
  avgPerfDrop: number | null;
  peakMatchRating: number | null;
  lowestMatchRating: number | null;
  subAppearances: number;
  ratedMatchesCount: number;
}

export interface PlayerTraitAxis {
  key: string;
  label: string;
  shortLabel: string;
  percentile: number | null;
  plotScore: number;
  rawDisplay: string;
  peerCount: number;
  description: string;
}

/**
 * Aggregates all injury spells for a single player into profile and match summary metrics.
 */
export function aggregatePlayer(playerName: string, spells: InjuryRecord[]): PlayerAggregate {
  const sorted = [...spells].sort(
    (a, b) => (b.injuryDate?.getTime() ?? 0) - (a.injuryDate?.getTime() ?? 0)
  );
  const clubs = Array.from(new Set(sorted.map((s) => s.club).filter(Boolean)));
  const seasons = Array.from(new Set(sorted.map((s) => s.season).filter(Boolean))).sort();

  const validRecDays = sorted
    .map((s) => s.recoveryDays)
    .filter((d): d is number => d !== null && Number.isFinite(d));

  const allRatings: number[] = [];
  let subAppearances = 0;
  for (const spell of sorted) {
    for (const m of [...spell.beforeMatches, ...spell.afterMatches]) {
      if (m.rating !== null && Number.isFinite(m.rating)) {
        allRatings.push(m.rating);
        if (m.wasSub) subAppearances += 1;
      }
    }
  }

  return {
    playerName,
    latestClub: sorted[0]?.club ?? 'Unknown',
    clubs,
    position: sorted[0]?.position ?? 'Unknown',
    latestAge: sorted.find((s) => s.age !== null)?.age ?? null,
    latestFifaRating: sorted.find((s) => s.fifaRating !== null)?.fifaRating ?? null,
    seasons,
    spells: sorted,
    totalRecoveryDays:
      validRecDays.length > 0 ? validRecDays.reduce((sum, d) => sum + d, 0) : null,
    avgRecoveryDays: meanStrict(validRecDays),
    avgRatingBefore: meanStrict(sorted.map((s) => s.avgRatingBefore)),
    avgRatingAfter: meanStrict(sorted.map((s) => s.avgRatingAfter)),
    ratingDelta: meanStrict(sorted.map((s) => s.ratingChange)),
    avgPerfDrop: meanStrict(sorted.map((s) => s.performanceDropIndex)),
    peakMatchRating: allRatings.length > 0 ? Math.max(...allRatings) : null,
    lowestMatchRating: allRatings.length > 0 ? Math.min(...allRatings) : null,
    subAppearances,
    ratedMatchesCount: allRatings.length,
  };
}

/**
 * Aggregates every player present in a filtered record array.
 */
export function aggregateAllPlayers(records: InjuryRecord[]): PlayerAggregate[] {
  const grouped = new Map<string, InjuryRecord[]>();
  for (const r of records) {
    const arr = grouped.get(r.playerName) ?? [];
    arr.push(r);
    grouped.set(r.playerName, arr);
  }
  return Array.from(grouped.entries()).map(([name, list]) => aggregatePlayer(name, list));
}

function computePercentileRank(
  targetValue: number | null,
  cohortValues: number[],
  higherIsBetter: boolean
): number | null {
  if (targetValue === null || !Number.isFinite(targetValue) || cohortValues.length === 0) {
    return null;
  }
  if (cohortValues.length === 1) return 50;

  let betterThanCount = 0;
  let equalCount = 0;
  for (const v of cohortValues) {
    if (Math.abs(v - targetValue) < 1e-9) {
      equalCount += 1;
    } else if (higherIsBetter ? v < targetValue : v > targetValue) {
      betterThanCount += 1;
    }
  }
  const rank = (betterThanCount + 0.5 * Math.max(0, equalCount - 1)) / (cohortValues.length - 1);
  return Math.max(0, Math.min(100, Math.round(rank * 100)));
}

/**
 * Computes 6 data-backed percentile traits comparing a player against peers (all players or same position).
 */
export function computePlayerTraitPercentiles(
  target: PlayerAggregate,
  allPlayers: PlayerAggregate[],
  scope: 'all' | 'position'
): PlayerTraitAxis[] {
  const peers =
    scope === 'position'
      ? allPlayers.filter((p) => p.position === target.position)
      : allPlayers;

  const extract = (getter: (p: PlayerAggregate) => number | null) =>
    peers.map(getter).filter((v): v is number => v !== null && Number.isFinite(v));

  const specs: Array<{
    key: string;
    label: string;
    shortLabel: string;
    higherIsBetter: boolean;
    getter: (p: PlayerAggregate) => number | null;
    formatter: (v: number | null) => string;
    description: string;
  }> = [
    {
      key: 'preForm',
      label: 'Pre-Injury Form',
      shortLabel: 'Pre Form',
      higherIsBetter: true,
      getter: (p) => p.avgRatingBefore,
      formatter: (v) => (v !== null ? `${v.toFixed(2)} avg` : 'N/A'),
      description: 'Mean match rating across sampled fixtures before injury',
    },
    {
      key: 'postForm',
      label: 'Post-Return Form',
      shortLabel: 'Post Form',
      higherIsBetter: true,
      getter: (p) => p.avgRatingAfter,
      formatter: (v) => (v !== null ? `${v.toFixed(2)} avg` : 'N/A'),
      description: 'Mean match rating across sampled fixtures after return',
    },
    {
      key: 'rebound',
      label: 'Comeback Rebound',
      shortLabel: 'Rebound',
      higherIsBetter: true,
      getter: (p) => p.ratingDelta,
      formatter: (v) => formatSigned(v, 2),
      description: 'Post-return minus pre-injury match rating delta',
    },
    {
      key: 'recoverySpeed',
      label: 'Recovery Speed',
      shortLabel: 'Recovery',
      higherIsBetter: false,
      getter: (p) => p.avgRecoveryDays,
      formatter: (v) => (v !== null ? `${v.toFixed(1)}d avg` : 'N/A'),
      description: 'Shorter average layoff duration ranks higher',
    },
    {
      key: 'teamStability',
      label: 'Team GD Stability',
      shortLabel: 'GD Stability',
      higherIsBetter: false,
      getter: (p) => p.avgPerfDrop,
      formatter: (v) => (v !== null ? `${formatSigned(v, 2)} drop` : 'N/A'),
      description: 'Smaller team goal-difference drop while player is absent ranks higher',
    },
    {
      key: 'fifaBaseline',
      label: 'FIFA Baseline',
      shortLabel: 'FIFA OVR',
      higherIsBetter: true,
      getter: (p) => p.latestFifaRating,
      formatter: (v) => (v !== null ? `${Math.round(v)} OVR` : 'N/A'),
      description: 'Latest recorded FIFA overall rating reference',
    },
  ];

  return specs.map((spec) => {
    const val = spec.getter(target);
    const cohort = extract(spec.getter);
    const percentile = computePercentileRank(val, cohort, spec.higherIsBetter);
    return {
      key: spec.key,
      label: spec.label,
      shortLabel: spec.shortLabel,
      percentile,
      plotScore: percentile ?? 0,
      rawDisplay: spec.formatter(val),
      peerCount: cohort.length,
      description: spec.description,
    };
  });
}
