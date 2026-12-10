import React, { useMemo } from 'react';
import { Award, CheckCircle2, TrendingUp } from 'lucide-react';
import { InjuryRecord } from '../types/injury';
import { computeComebackLeaderboard, formatSigned, meanStrict } from '../utils/analytics';
import { ComebackLeaderboardTable } from '../components/visualizations/ComebackLeaderboardTable';
import { KPICard } from '../components/UI';

interface RecoveryComebacksPageProps {
  records: InjuryRecord[];
  onInspectPlayer: (playerName: string) => void;
}

export const RecoveryComebacksPage: React.FC<RecoveryComebacksPageProps> = ({
  records,
  onInspectPlayer,
}) => {
  const leaderboard = useMemo(() => computeComebackLeaderboard(records), [records]);

  const positiveCount = useMemo(
    () => leaderboard.filter((e) => e.ratingChange > 0).length,
    [leaderboard]
  );

  const avgRebound = useMemo(
    () => meanStrict(leaderboard.map((e) => e.ratingChange)),
    [leaderboard]
  );

  const topComeback = leaderboard[0] ?? null;

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          label="Qualified Comeback Spells"
          value={String(leaderboard.length)}
          helper={`Excluded ${records.length - leaderboard.length} without pre & post ratings`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KPICard
          label="Positive Rating Rebounds"
          value={
            leaderboard.length > 0
              ? `${((positiveCount / leaderboard.length) * 100).toFixed(1)}%`
              : 'N/A'
          }
          helper={`${positiveCount} spells improved post-return`}
          accent="brand"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KPICard
          label="Mean Post-Return Delta"
          value={formatSigned(avgRebound, 2)}
          helper="Average across qualified spells"
        />
        <KPICard
          label="Leading Comeback"
          value={topComeback ? formatSigned(topComeback.ratingChange, 2) : 'N/A'}
          helper={
            topComeback
              ? `${topComeback.playerName} (${topComeback.club})`
              : 'No qualified records'
          }
          accent="gold"
          icon={<Award className="h-4 w-4" />}
        />
      </div>

      {/* COMPULSORY VISUALIZATION 5: LEADERBOARD TABLE */}
      <ComebackLeaderboardTable
        records={records}
        onInspectPlayer={onInspectPlayer}
        badge="Assignment Viz 5"
      />
    </div>
  );
};
