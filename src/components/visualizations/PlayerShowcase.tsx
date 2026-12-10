import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Layers,
  Search,
  Shield,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { InjuryRecord, MatchSample } from '../../types/injury';
import {
  PlayerAggregate,
  computePlayerTraitPercentiles,
  formatNum,
  formatSigned,
} from '../../utils/analytics';
import { Card, ChartTooltipCard, EmptyState } from '../UI';

interface PlayerShowcaseProps {
  player: PlayerAggregate;
  allPlayers: PlayerAggregate[];
  playerNames: string[];
  selectedPlayer: string;
  onSelectPlayer: (name: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedSeason: string;
  onSelectSeason: (season: string) => void;
  availableSeasons: string[];
}

const CLUB_BADGES: Record<string, { code: string; accent: string }> = {
  Newcastle: { code: 'NEW', accent: '#3B4252' },
  Arsenal: { code: 'ARS', accent: '#B8333A' },
  'Aston Villa': { code: 'AVL', accent: '#7B1E3E' },
  'Man United': { code: 'MUN', accent: '#B91C1C' },
  Brentford: { code: 'BRE', accent: '#C83232' },
  Tottenham: { code: 'TOT', accent: '#334155' },
  Burnley: { code: 'BUR', accent: '#6D1D47' },
  Everton: { code: 'EVE', accent: '#1D4ED8' },
};

function getClubBadge(club: string): { code: string; accent: string } {
  if (CLUB_BADGES[club]) return CLUB_BADGES[club];
  const letters = club
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 3);
  return { code: letters || 'CLB', accent: '#173D32' };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

interface FixtureNode {
  id: string;
  slotLabel: string;
  sample: MatchSample;
  x: number;
  y: number;
}

type FixtureFilter = 'all' | 'before' | 'missed' | 'after' | 'win' | 'lose';

interface TrajectoryPoint {
  key: string;
  label: string;
  subLabel: string;
  rating: number;
  club: string;
  clubCode: string;
  showClubBadge: boolean;
  context: string;
  fifa: number | null;
}

export const PlayerShowcase: React.FC<PlayerShowcaseProps> = ({
  player,
  allPlayers,
  playerNames,
  selectedPlayer,
  onSelectPlayer,
  searchQuery,
  onSearchChange,
  selectedSeason,
  onSelectSeason,
  availableSeasons,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const [traitScope, setTraitScope] = useState<'all' | 'position'>('all');
  const [spellIdx, setSpellIdx] = useState(0);
  const [fixtureFilter, setFixtureFilter] = useState<FixtureFilter>('all');
  const [selectedFixtureId, setSelectedFixtureId] = useState<string>('');

  const filteredPlayerList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return playerNames;
    return playerNames.filter((name) => {
      if (name.toLowerCase().includes(q)) return true;
      const found = allPlayers.find((p) => p.playerName === name);
      return found ? found.clubs.some((c) => c.toLowerCase().includes(q)) : false;
    });
  }, [playerNames, searchQuery, allPlayers]);

  // Keep spell index valid whenever player or season filter changes
  const chronologicalSpells = useMemo(() => {
    return [...player.spells].sort(
      (a, b) => (a.injuryDate?.getTime() ?? 0) - (b.injuryDate?.getTime() ?? 0)
    );
  }, [player.spells]);

  useEffect(() => {
    const bestIdx = chronologicalSpells.findIndex((s) => s.hasSufficientRatings);
    setSpellIdx(bestIdx >= 0 ? bestIdx : 0);
    setFixtureFilter('all');
    setSelectedFixtureId('');
  }, [player.playerName, selectedSeason, chronologicalSpells.length]);

  const activeSpell: InjuryRecord | undefined =
    chronologicalSpells[spellIdx] ?? chronologicalSpells[0];

  const traits = useMemo(
    () => computePlayerTraitPercentiles(player, allPlayers, traitScope),
    [player, allPlayers, traitScope]
  );

  // Career / Form Trajectory points: multi-spell when >= 2 rated checkpoints, else match-by-match
  const trajectoryData = useMemo<{
    mode: 'spells' | 'matches';
    points: TrajectoryPoint[];
  }>(() => {
    const spellPoints: TrajectoryPoint[] = [];
    let prevClub = '';

    for (const s of chronologicalSpells) {
      const clubCode = getClubBadge(s.club).code;
      const clubChanged = s.club !== prevClub;

      if (s.avgRatingBefore !== null) {
        spellPoints.push({
          key: `${s.id}-pre`,
          label: `${s.season.slice(2)} Pre`,
          subLabel: `${s.injuryDateStr} · Pre-Injury`,
          rating: Number(s.avgRatingBefore.toFixed(2)),
          club: s.club,
          clubCode,
          showClubBadge: clubChanged,
          context: `${s.injuryCategory} (${s.injuryDateStr})`,
          fifa: s.fifaRating,
        });
        prevClub = s.club;
      }

      if (s.avgRatingAfter !== null) {
        const showOnPost = s.avgRatingBefore === null && clubChanged;
        spellPoints.push({
          key: `${s.id}-post`,
          label: `${s.season.slice(2)} Post`,
          subLabel: `${s.returnDateStr} · Post-Return`,
          rating: Number(s.avgRatingAfter.toFixed(2)),
          club: s.club,
          clubCode,
          showClubBadge: showOnPost,
          context: `Returned ${s.returnDateStr} (${s.recoveryDays !== null ? `${s.recoveryDays}d` : s.dateStatus})`,
          fifa: s.fifaRating,
        });
        prevClub = s.club;
      }
    }

    if (spellPoints.length >= 2) {
      return { mode: 'spells', points: spellPoints };
    }

    const matchPoints: TrajectoryPoint[] = [];
    for (const s of chronologicalSpells) {
      const clubCode = getClubBadge(s.club).code;
      s.beforeMatches.forEach((m, i) => {
        if (m.rating !== null) {
          matchPoints.push({
            key: `${s.id}-b-${i}`,
            label: `Pre M${i + 1}`,
            subLabel: m.opposition ? `vs ${m.opposition}` : 'Pre-Injury Match',
            rating: m.rating,
            club: s.club,
            clubCode,
            showClubBadge: i === 0,
            context: `${s.injuryCategory} · ${m.result?.toUpperCase() ?? 'N/A'}`,
            fifa: s.fifaRating,
          });
        }
      });
      s.afterMatches.forEach((m, i) => {
        if (m.rating !== null) {
          matchPoints.push({
            key: `${s.id}-a-${i}`,
            label: `Post M${i + 1}`,
            subLabel: m.opposition ? `vs ${m.opposition}` : 'Post-Return Match',
            rating: m.rating,
            club: s.club,
            clubCode,
            showClubBadge: false,
            context: `Returned ${s.returnDateStr} · ${m.result?.toUpperCase() ?? 'N/A'}`,
            fifa: s.fifaRating,
          });
        }
      });
    }
    return { mode: 'matches', points: matchPoints };
  }, [chronologicalSpells]);

  // Build interactive fixture nodes for the active spell on the tactical pitch diagram
  const fixtureNodes = useMemo<FixtureNode[]>(() => {
    if (!activeSpell) return [];
    const nodes: FixtureNode[] = [];

    const prePositions = [
      { x: 46, y: 42 },
      { x: 74, y: 98 },
      { x: 52, y: 152 },
    ];
    const missedPositions = [
      { x: 156, y: 46 },
      { x: 175, y: 98 },
      { x: 158, y: 150 },
    ];
    const postPositions = [
      { x: 266, y: 42 },
      { x: 294, y: 98 },
      { x: 270, y: 152 },
    ];

    activeSpell.beforeMatches.forEach((m, idx) => {
      if (m.opposition || m.result || m.rating !== null || m.gd !== null) {
        nodes.push({
          id: `before-${m.slot}`,
          slotLabel: `Pre M${m.slot}`,
          sample: m,
          ...prePositions[idx],
        });
      }
    });
    activeSpell.missedMatches.forEach((m, idx) => {
      if (m.opposition || m.result || m.gd !== null) {
        nodes.push({
          id: `missed-${m.slot}`,
          slotLabel: `Missed M${m.slot}`,
          sample: m,
          ...missedPositions[idx],
        });
      }
    });
    activeSpell.afterMatches.forEach((m, idx) => {
      if (m.opposition || m.result || m.rating !== null || m.gd !== null) {
        nodes.push({
          id: `after-${m.slot}`,
          slotLabel: `Post M${m.slot}`,
          sample: m,
          ...postPositions[idx],
        });
      }
    });

    return nodes;
  }, [activeSpell]);

  const filteredFixtureNodes = useMemo(() => {
    return fixtureNodes.filter((n) => {
      if (fixtureFilter === 'all') return true;
      if (fixtureFilter === 'before' || fixtureFilter === 'missed' || fixtureFilter === 'after') {
        return n.sample.phase === fixtureFilter;
      }
      return n.sample.result === fixtureFilter;
    });
  }, [fixtureNodes, fixtureFilter]);

  useEffect(() => {
    if (filteredFixtureNodes.length === 0) {
      setSelectedFixtureId('');
      return;
    }
    if (!filteredFixtureNodes.some((n) => n.id === selectedFixtureId)) {
      setSelectedFixtureId(filteredFixtureNodes[0].id);
    }
  }, [filteredFixtureNodes, selectedFixtureId]);

  const selectedNode =
    filteredFixtureNodes.find((n) => n.id === selectedFixtureId) ??
    filteredFixtureNodes[0] ??
    null;

  const clubBadge = getClubBadge(player.latestClub);
  const gridColor = isDark ? '#2B3931' : '#E3E9E3';
  const tickColor = isDark ? '#9EADA3' : '#78847D';
  const radarColor = isDark ? '#7FA4FF' : '#2557D6';
  const lineColor = isDark ? '#A6C7B2' : '#173D32';
  const goldColor = '#C4A46B';

  const fixtureCounts = useMemo(() => {
    return {
      all: fixtureNodes.length,
      before: fixtureNodes.filter((n) => n.sample.phase === 'before').length,
      missed: fixtureNodes.filter((n) => n.sample.phase === 'missed').length,
      after: fixtureNodes.filter((n) => n.sample.phase === 'after').length,
      win: fixtureNodes.filter((n) => n.sample.result === 'win').length,
      lose: fixtureNodes.filter((n) => n.sample.result === 'lose').length,
    };
  }, [fixtureNodes]);

  return (
    <div className="space-y-5">
      {/* Top Showcase Navigation & Search Strip */}
      <Card className="px-4 py-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="text-[var(--text-secondary)]">Players</span>
            <span className="text-[var(--text-secondary)]">›</span>
            <span className="font-semibold text-[var(--text-primary)]">{player.playerName}</span>
            <span className="ml-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--brand-primary)]">
              {player.latestClub}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Season filter scoped to this player */}
            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <select
                aria-label="Filter player seasons"
                value={selectedSeason}
                onChange={(e) => onSelectSeason(e.target.value)}
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] pl-8 pr-3 text-[12px] font-medium text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
              >
                <option value="All">All Seasons ({availableSeasons.length})</option>
                {availableSeasons.map((s) => (
                  <option key={s} value={s}>
                    Season {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Player search input */}
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-secondary)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const nextQ = e.target.value;
                  onSearchChange(nextQ);
                  const match = playerNames.find((n) =>
                    n.toLowerCase().includes(nextQ.trim().toLowerCase())
                  );
                  if (match && nextQ.trim().length > 1) onSelectPlayer(match);
                }}
                placeholder="Search players or clubs…"
                className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] pl-9 pr-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            {/* Direct player selector */}
            <select
              aria-label="Select player profile"
              value={selectedPlayer}
              onChange={(e) => onSelectPlayer(e.target.value)}
              className="h-9 max-w-[210px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px] font-medium text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
            >
              {filteredPlayerList.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Row 1: Hero Player Card (left 7 cols) + Player Traits Radar (right 5 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Hero Player Profile Card */}
        <Card className="relative overflow-hidden xl:col-span-7">
          {/* Subtle club-inspired header backdrop */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-44 opacity-90"
            style={{
              background: isDark
                ? `radial-gradient(circle at 14% 25%, ${clubBadge.accent}55 0%, rgba(25,35,31,0) 68%)`
                : `radial-gradient(circle at 14% 25%, ${clubBadge.accent}22 0%, rgba(255,255,255,0) 68%)`,
            }}
          />

          <div className="relative flex h-full flex-col justify-between p-5">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              {/* Stylized Club Watermark + Player Monogram Card */}
              <div className="relative flex h-40 w-full shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] sm:w-40">
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none text-[54px] font-black tracking-tighter opacity-[0.08]"
                  style={{ color: clubBadge.accent }}
                >
                  {clubBadge.code}
                </span>
                <div
                  className="absolute flex h-20 w-20 items-center justify-center rounded-full border-2 text-[26px] font-bold tracking-tight text-white shadow-sm"
                  style={{
                    backgroundColor: clubBadge.accent,
                    borderColor: isDark ? '#2B3931' : '#FFFFFF',
                  }}
                >
                  {getInitials(player.playerName)}
                </div>
                <div className="absolute bottom-2.5 flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  <span>{clubBadge.code}</span>
                  <span className="text-[var(--text-secondary)]">·</span>
                  <span>{player.position.split(' ').map((w) => w[0]).join('')}</span>
                </div>
              </div>

              {/* Player Identity & Bio Attributes */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[26px] font-bold leading-tight tracking-tight text-[var(--text-primary)]">
                      {player.playerName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {player.clubs.join(' → ')}
                      </span>
                      <span>·</span>
                      <span>
                        {player.latestAge !== null ? `${player.latestAge} years old` : 'Age N/A'}
                      </span>
                      <span>·</span>
                      <span>{player.position}</span>
                    </div>
                  </div>

                  {/* FIFA OVR Reference Badge */}
                  <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5">
                    <Shield className="h-4 w-4 text-[#C4A46B]" />
                    <div>
                      <div className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                        FIFA OVR
                      </div>
                      <div className="text-[15px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
                        {player.latestFifaRating ?? 'N/A'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2-Column Metadata Grid (matching screenshot's clean icon + label layout) */}
                <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <Users className="h-3.5 w-3.5" />
                      <span>Latest Club</span>
                    </div>
                    <div className="mt-0.5 truncate text-[13px] font-semibold text-[var(--text-primary)]">
                      {player.latestClub}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <Layers className="h-3.5 w-3.5" />
                      <span>Seasons</span>
                    </div>
                    <div className="mt-0.5 truncate text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
                      {player.seasons.length > 1
                        ? `${player.seasons[0]}–${player.seasons[player.seasons.length - 1].slice(2)}`
                        : player.seasons[0] ?? 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Total Layoff</span>
                    </div>
                    <div className="mt-0.5 text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
                      {player.totalRecoveryDays !== null ? `${player.totalRecoveryDays} days` : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>Rated Matches</span>
                    </div>
                    <div className="mt-0.5 text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
                      {player.ratedMatchesCount}{' '}
                      <span className="text-[11px] font-normal text-[var(--text-secondary)]">
                        ({player.subAppearances} sub)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom 4-Stat Strip */}
            <div className="mt-5 grid grid-cols-2 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-4 py-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Injury Spells</div>
                <div className="mt-1 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                  {player.spells.length}
                </div>
              </div>
              <div className="px-4 py-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Avg Recovery</div>
                <div className="mt-1 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                  {player.avgRecoveryDays !== null ? `${player.avgRecoveryDays.toFixed(1)}d` : 'N/A'}
                </div>
              </div>
              <div className="px-4 py-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Pre-Injury Avg</div>
                <div className="mt-1 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                  {formatNum(player.avgRatingBefore, 2)}
                </div>
              </div>
              <div className="px-4 py-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Post − Pre Delta</div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className={`text-[20px] font-bold tabular-nums ${
                      player.ratingDelta === null
                        ? 'text-[var(--text-primary)]'
                        : player.ratingDelta >= 0
                        ? 'text-[var(--brand-primary)]'
                        : 'text-[var(--status-neg)]'
                    }`}
                  >
                    {formatSigned(player.ratingDelta, 2)}
                  </span>
                  {player.ratingDelta !== null &&
                    (player.ratingDelta >= 0 ? (
                      <ArrowUpRight className="h-4 w-4 text-[var(--brand-primary)]" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4 text-[var(--status-neg)]" />
                    ))}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Player Traits Radar Chart */}
        <Card className="flex flex-col justify-between p-5 xl:col-span-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  Player Traits
                </h3>
                <span
                  title="Percentile ranks (0–100%) computed strictly from player_injuries_impact.csv records."
                  className="text-[var(--text-secondary)]"
                >
                  <Info className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="text-[12px] text-[var(--text-secondary)]">
                {traitScope === 'position'
                  ? `Compared to ${player.position} peers`
                  : `Compared to all ${allPlayers.length} tracked players`}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setTraitScope('all')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  traitScope === 'all'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Players
              </button>
              <button
                type="button"
                onClick={() => setTraitScope('position')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  traitScope === 'position'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Same Position
              </button>
            </div>
          </div>

          <div className="mt-2 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                data={traits}
                outerRadius="64%"
                margin={{ top: 18, right: 42, bottom: 18, left: 42 }}
              >
                <PolarGrid stroke={gridColor} />
                <PolarAngleAxis
                  dataKey="shortLabel"
                  tick={(props) => {
                    const { x, y, payload, textAnchor } = props as {
                      x: number;
                      y: number;
                      payload: { value: string };
                      textAnchor: 'start' | 'middle' | 'end' | 'inherit';
                    };
                    const axis = traits.find((t) => t.shortLabel === payload.value);
                    const pctText =
                      axis?.percentile !== null && axis?.percentile !== undefined
                        ? `${axis.percentile}%`
                        : 'N/A';
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text
                          x={0}
                          y={-4}
                          textAnchor={textAnchor}
                          fill={isDark ? '#EDF3EE' : '#252D29'}
                          fontSize={11}
                          fontWeight={700}
                        >
                          {pctText}
                        </text>
                        <text
                          x={0}
                          y={10}
                          textAnchor={textAnchor}
                          fill={tickColor}
                          fontSize={10}
                        >
                          {payload.value}
                        </text>
                      </g>
                    );
                  }}
                />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof traits)[number];
                    return (
                      <ChartTooltipCard
                        title={item.label}
                        rows={[
                          {
                            label: 'Percentile Rank',
                            value: item.percentile !== null ? `${item.percentile}%` : 'N/A',
                            highlight: true,
                          },
                          { label: 'Actual Value', value: item.rawDisplay },
                          { label: 'Peer Sample', value: `${item.peerCount} players` },
                        ]}
                      />
                    );
                  }}
                />
                <Radar
                  name={player.playerName}
                  dataKey="plotScore"
                  stroke={radarColor}
                  strokeWidth={2}
                  fill={radarColor}
                  fillOpacity={isDark ? 0.34 : 0.22}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Row 2: Career Form Trajectory (left 6 cols) + Match & Pitch Context Inspector (right 6 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Career Form & Rating Trajectory */}
        <Card className="p-5 xl:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                Form &amp; Rating Trajectory
              </h3>
              <p className="text-[12px] text-[var(--text-secondary)]">
                {trajectoryData.mode === 'spells'
                  ? 'Pre-injury & post-return match rating progression across spells (with club badges).'
                  : 'Chronological match-by-match rating curve for recorded fixtures.'}
              </p>
            </div>
            {player.peakMatchRating !== null && (
              <span className="text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
                Peak: <strong className="text-[var(--text-primary)]">{player.peakMatchRating.toFixed(1)}</strong>
              </span>
            )}
          </div>

          {/* 4 Mini Summary Cards (inspired by transfer value summary row) */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Post-Return Avg
              </div>
              <div className="mt-1 text-[17px] font-bold text-[var(--text-primary)] tabular-nums">
                {formatNum(player.avgRatingAfter, 2)}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Peak Match
              </div>
              <div className="mt-1 text-[17px] font-bold text-[var(--text-primary)] tabular-nums">
                {formatNum(player.peakMatchRating, 1)}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Lowest Match
              </div>
              <div className="mt-1 text-[17px] font-bold text-[var(--text-primary)] tabular-nums">
                {formatNum(player.lowestMatchRating, 1)}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Net Form Δ
              </div>
              <div
                className={`mt-1 text-[17px] font-bold tabular-nums ${
                  player.ratingDelta === null
                    ? 'text-[var(--text-primary)]'
                    : player.ratingDelta >= 0
                    ? 'text-[var(--brand-primary)]'
                    : 'text-[var(--status-neg)]'
                }`}
              >
                {formatSigned(player.ratingDelta, 2)}
              </div>
            </div>
          </div>

          <div className="mt-4 h-[230px] w-full">
            {trajectoryData.points.length === 0 ? (
              <EmptyState
                title="No match ratings recorded"
                description="This player has no numeric pre/post-injury match ratings in the current filter scope."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={trajectoryData.points}
                  margin={{ top: 18, right: 16, left: -12, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="playerRatingFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={lineColor} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={lineColor} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[4, 10]}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <ReferenceLine y={6.5} stroke={gridColor} strokeDasharray="4 4" />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as TrajectoryPoint;
                      return (
                        <ChartTooltipCard
                          title={`${pt.club} · ${pt.subLabel}`}
                          rows={[
                            {
                              label: 'Match Rating',
                              value: pt.rating.toFixed(2),
                              highlight: true,
                            },
                            { label: 'Spell Context', value: pt.context },
                            {
                              label: 'Season FIFA OVR',
                              value: pt.fifa !== null ? String(pt.fifa) : 'N/A',
                            },
                          ]}
                        />
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rating"
                    stroke="none"
                    fill="url(#playerRatingFill)"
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
                        payload: TrajectoryPoint;
                      };
                      const badgeStyle = getClubBadge(payload.club);
                      if (payload.showClubBadge) {
                        return (
                          <g key={`${payload.key}-${cx}`} transform={`translate(${cx},${cy})`}>
                            <circle
                              r={11}
                              fill={badgeStyle.accent}
                              stroke={isDark ? '#19231F' : '#FFFFFF'}
                              strokeWidth={2}
                            />
                            <text
                              x={0}
                              y={3.5}
                              textAnchor="middle"
                              fill="#FFFFFF"
                              fontSize={7.5}
                              fontWeight={700}
                            >
                              {payload.clubCode}
                            </text>
                          </g>
                        );
                      }
                      return (
                        <circle
                          key={`${payload.key}-${cx}`}
                          cx={cx}
                          cy={cy}
                          r={4.5}
                          fill={payload.label.includes('Post') ? goldColor : lineColor}
                          stroke={isDark ? '#19231F' : '#FFFFFF'}
                          strokeWidth={1.5}
                        />
                      );
                    }}
                    activeDot={{ r: 6.5, fill: goldColor }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Interactive Match & Pitch Context Inspector */}
        <Card className="p-5 xl:col-span-6">
          {!activeSpell ? (
            <EmptyState
              title="No injury spell selected"
              description="Adjust filters to inspect fixture context."
            />
          ) : (
            <div key={activeSpell.id} className="animate-tab-enter flex h-full flex-col justify-between gap-4">
              {/* Top spell selector bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-[var(--text-primary)]">
                    <span>{activeSpell.season}</span>
                    <span className="text-[var(--text-secondary)]">·</span>
                    <span>{activeSpell.injuryCategory}</span>
                  </div>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    {activeSpell.injuryDateStr} → {activeSpell.returnDateStr} ·{' '}
                    {activeSpell.recoveryDays !== null
                      ? `${activeSpell.recoveryDays} days layoff`
                      : activeSpell.dateStatus}
                  </p>
                </div>

                {chronologicalSpells.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSpellIdx((i) => Math.max(0, i - 1))}
                      disabled={spellIdx === 0}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-primary)] disabled:opacity-40"
                      aria-label="Previous injury spell"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-1.5 text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
                      Spell {spellIdx + 1}/{chronologicalSpells.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSpellIdx((i) => Math.min(chronologicalSpells.length - 1, i + 1))
                      }
                      disabled={spellIdx >= chronologicalSpells.length - 1}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-primary)] disabled:opacity-40"
                      aria-label="Next injury spell"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Pitch Map (left) + Selected Match Detail & Filter Pills (right) */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                {/* Tactical Pitch Fixture Map */}
                <div className="flex flex-col justify-between md:col-span-7">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                    <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      <span>Pre-Injury</span>
                      <span className="text-[#C4A46B]">Missed</span>
                      <span>Post-Return</span>
                    </div>
                    <svg
                      viewBox="0 0 340 192"
                      className="w-full rounded-lg"
                      role="img"
                      aria-label="Tactical match context map across pre-injury, missed, and post-return fixtures"
                    >
                      <rect
                        x="0"
                        y="0"
                        width="340"
                        height="192"
                        rx="8"
                        fill={isDark ? '#141D1A' : '#EEF2EE'}
                      />
                      {/* Pitch markings */}
                      <rect
                        x="10"
                        y="10"
                        width="320"
                        height="172"
                        rx="4"
                        fill="none"
                        stroke={gridColor}
                        strokeWidth="1.5"
                      />
                      <line
                        x1="116"
                        y1="10"
                        x2="116"
                        y2="182"
                        stroke={gridColor}
                        strokeDasharray="4 4"
                      />
                      <line
                        x1="224"
                        y1="10"
                        x2="224"
                        y2="182"
                        stroke={gridColor}
                        strokeDasharray="4 4"
                      />
                      {/* Center injury zone circle */}
                      <circle
                        cx="170"
                        cy="96"
                        r="30"
                        fill="none"
                        stroke={gridColor}
                        strokeWidth="1.5"
                      />
                      {/* Penalty boxes */}
                      <rect
                        x="10"
                        y="50"
                        width="34"
                        height="92"
                        fill="none"
                        stroke={gridColor}
                        strokeWidth="1.2"
                      />
                      <rect
                        x="296"
                        y="50"
                        width="34"
                        height="92"
                        fill="none"
                        stroke={gridColor}
                        strokeWidth="1.2"
                      />

                      {/* Fixture nodes */}
                      {filteredFixtureNodes.map((node) => {
                        const isSelected = selectedNode?.id === node.id;
                        const res = node.sample.result;
                        const fill =
                          node.sample.phase === 'missed'
                            ? isDark
                              ? '#334155'
                              : '#94A3B8'
                            : res === 'win'
                            ? '#3B6EF6'
                            : res === 'lose'
                            ? '#E05252'
                            : isDark
                            ? '#CBD5E1'
                            : '#475569';
                        return (
                          <g
                            key={node.id}
                            transform={`translate(${node.x},${node.y})`}
                            className="cursor-pointer"
                            onClick={() => setSelectedFixtureId(node.id)}
                          >
                            {isSelected && (
                              <circle
                                r={16}
                                fill="none"
                                stroke={goldColor}
                                strokeWidth={2}
                                strokeDasharray="3 2"
                              />
                            )}
                            <circle
                              r={11.5}
                              fill={fill}
                              stroke={isDark ? '#141D1A' : '#FFFFFF'}
                              strokeWidth={2}
                            />
                            <text
                              y={3.5}
                              textAnchor="middle"
                              fill="#FFFFFF"
                              fontSize={8.5}
                              fontWeight={700}
                            >
                              {node.sample.rating !== null
                                ? node.sample.rating.toFixed(1)
                                : node.sample.result
                                ? node.sample.result[0].toUpperCase()
                                : '—'}
                            </text>
                            <text
                              y={21}
                              textAnchor="middle"
                              fill={tickColor}
                              fontSize={8}
                              fontWeight={600}
                            >
                              {node.sample.opposition
                                ? node.sample.opposition.slice(0, 7)
                                : node.slotLabel}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    {/* Legend */}
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[10px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#3B6EF6]" /> Win
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#475569] dark:bg-[#CBD5E1]" /> Draw
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#E05252]" /> Loss
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#94A3B8] dark:bg-[#334155]" /> Missed
                      </span>
                    </div>
                  </div>

                  {/* 4 Spell Metric Boxes */}
                  <div className="mt-2.5 grid grid-cols-4 gap-2 text-center">
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2">
                      <div className="text-[14px] font-bold text-[var(--text-primary)] tabular-nums">
                        {formatNum(activeSpell.avgRatingBefore, 2)}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)]">Pre Avg</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2">
                      <div className="text-[14px] font-bold text-[var(--text-primary)] tabular-nums">
                        {formatNum(activeSpell.avgRatingAfter, 2)}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)]">Post Avg</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2">
                      <div className="text-[14px] font-bold text-[#C4A46B] tabular-nums">
                        {formatSigned(activeSpell.performanceDropIndex, 2)}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)]">GD Drop</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2">
                      <div className="text-[14px] font-bold text-[var(--text-primary)] tabular-nums">
                        {activeSpell.missedWins}-{activeSpell.missedDraws}-{activeSpell.missedLosses}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)]">Miss W-D-L</div>
                    </div>
                  </div>
                </div>

                {/* Selected Match Detail + Filter Pills */}
                <div className="flex flex-col justify-between gap-3 md:col-span-5">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    {selectedNode ? (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                            {selectedNode.slotLabel}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                              selectedNode.sample.result === 'win'
                                ? 'bg-[#3B6EF6]/15 text-[#3B6EF6]'
                                : selectedNode.sample.result === 'lose'
                                ? 'bg-[#E05252]/15 text-[#E05252]'
                                : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {selectedNode.sample.result ?? 'N/A'}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-[12px]">
                          <div className="flex justify-between">
                            <span className="text-[var(--text-secondary)]">Opposition</span>
                            <span className="font-semibold text-[var(--text-primary)]">
                              {selectedNode.sample.opposition ?? 'N/A'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[var(--text-secondary)]">Team GD</span>
                            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                              {selectedNode.sample.gd !== null
                                ? selectedNode.sample.gd > 0
                                  ? `+${selectedNode.sample.gd}`
                                  : selectedNode.sample.gd
                                : 'N/A'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[var(--text-secondary)]">Player Rating</span>
                            <span className="font-semibold text-[#C4A46B] tabular-nums">
                              {selectedNode.sample.phase === 'missed'
                                ? 'Absent'
                                : selectedNode.sample.rating !== null
                                ? `${selectedNode.sample.rating.toFixed(1)}${
                                    selectedNode.sample.wasSub ? ' (Sub)' : ''
                                  }`
                                : selectedNode.sample.rawRating ?? 'N/A'}
                            </span>
                          </div>
                        </div>
                        {selectedNode.sample.ratingIssue && (
                          <div className="flex items-start gap-1.5 rounded bg-[#C4A46B]/10 p-2 text-[10px] text-[#C4A46B]">
                            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                            <span>{selectedNode.sample.ratingIssue}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-4 text-center text-[12px] text-[var(--text-secondary)]">
                        No fixtures match the active filter.
                      </div>
                    )}
                  </div>

                  {/* Filter Pills */}
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Filter Fixtures
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'All', count: fixtureCounts.all },
                          { id: 'before', label: 'Pre-Injury', count: fixtureCounts.before },
                          { id: 'missed', label: 'Missed', count: fixtureCounts.missed },
                          { id: 'after', label: 'Post-Return', count: fixtureCounts.after },
                          { id: 'win', label: 'Wins', count: fixtureCounts.win },
                          { id: 'lose', label: 'Losses', count: fixtureCounts.lose },
                        ] as Array<{ id: FixtureFilter; label: string; count: number }>
                      ).map((pill) => {
                        const active = fixtureFilter === pill.id;
                        return (
                          <button
                            key={pill.id}
                            type="button"
                            onClick={() => setFixtureFilter(pill.id)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors tabular-nums ${
                              active
                                ? 'border-[var(--brand-primary)] bg-[var(--bg-card)] text-[var(--brand-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {pill.label} <span className="opacity-75">{pill.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
