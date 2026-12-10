import React, { useMemo, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { InjuryRecord } from '../../types/injury';
import { computeClubMonthHeatmap, HeatmapCell } from '../../utils/analytics';
import { Card, CardHeader, EmptyState } from '../UI';

interface ClubMonthHeatmapProps {
  records: InjuryRecord[];
  badge?: string;
}

export const ClubMonthHeatmap: React.FC<ClubMonthHeatmapProps> = ({
  records,
  badge,
}) => {
  const { resolvedTheme } = useTheme();
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  const { clubs, months, cells, maxCount } = useMemo(
    () => computeClubMonthHeatmap(records),
    [records]
  );

  const isDark = resolvedTheme === 'dark';

  const getCellStyle = (count: number) => {
    if (count === 0 || maxCount === 0) {
      return {
        backgroundColor: isDark ? '#202D27' : '#F3F5F1',
        color: isDark ? '#779A86' : '#78847D',
      };
    }
    const ratio = count / maxCount;
    if (isDark) {
      // Restrained sage-to-mint progression on dark card
      const alpha = 0.2 + ratio * 0.72;
      return {
        backgroundColor: `rgba(166, 199, 178, ${alpha.toFixed(2)})`,
        color: ratio > 0.55 ? '#111916' : '#EDF3EE',
      };
    }
    // Restrained forest-green progression on light card
    const alpha = 0.14 + ratio * 0.86;
    return {
      backgroundColor: `rgba(23, 61, 50, ${alpha.toFixed(2)})`,
      color: ratio > 0.45 ? '#FFFFFF' : '#173D32',
    };
  };

  return (
    <Card>
      <CardHeader
        title="Injury Frequency Across Months and Clubs"
        subtitle="Monthly distribution of injury start dates across clubs. Hover any cell to inspect club share and leading injury type."
        badge={badge}
        action={
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
            <span>Low</span>
            <div className="flex items-center gap-0.5">
              {[0, 0.25, 0.5, 0.75, 1].map((step) => (
                <span
                  key={step}
                  className="h-3 w-4 rounded-sm border border-[var(--border-subtle)]"
                  style={getCellStyle(Math.round(step * Math.max(1, maxCount)))}
                />
              ))}
            </div>
            <span>High ({maxCount})</span>
          </div>
        }
      />

      <div className="p-5">
        {clubs.length === 0 ? (
          <EmptyState
            title="No monthly club data"
            description="No injury records with valid injury dates match the current filter criteria."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <div className="min-w-[680px]">
                {/* Header row */}
                <div className="mb-1.5 grid grid-cols-[130px_repeat(12,minmax(0,1fr))] gap-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    Club
                  </div>
                  {months.map((m) => (
                    <div
                      key={m}
                      className="text-center text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      {m}
                    </div>
                  ))}
                </div>

                {/* Club rows */}
                <div className="space-y-1.5">
                  {clubs.map((club) => {
                    const rowCells = cells.filter((c) => c.club === club);
                    return (
                      <div
                        key={club}
                        className="grid grid-cols-[130px_repeat(12,minmax(0,1fr))] items-center gap-1.5"
                      >
                        <div className="truncate pr-2 text-[12px] font-medium text-[var(--text-primary)]">
                          {club}
                        </div>
                        {rowCells.map((cell) => {
                          const style = getCellStyle(cell.count);
                          const isHovered =
                            hoveredCell?.club === cell.club &&
                            hoveredCell?.monthIndex === cell.monthIndex;
                          return (
                            <button
                              key={`${cell.club}-${cell.month}`}
                              type="button"
                              onMouseEnter={() => setHoveredCell(cell)}
                              onFocus={() => setHoveredCell(cell)}
                              onMouseLeave={() => setHoveredCell(null)}
                              style={style}
                              className={`flex h-9 items-center justify-center rounded-md text-[12px] font-semibold tabular-nums transition-transform ${
                                isHovered
                                  ? 'ring-2 ring-[#C4A46B] ring-offset-1 ring-offset-[var(--bg-card)]'
                                  : ''
                              }`}
                              aria-label={`${cell.club} in ${cell.month}: ${cell.count} injuries`}
                            >
                              {cell.count}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Interactive inspection bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[12px]">
              {hoveredCell ? (
                <>
                  <div className="font-medium text-[var(--text-primary)]">
                    {hoveredCell.club} · {hoveredCell.month}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-[var(--text-secondary)]">
                    <span>
                      Injuries:{' '}
                      <strong className="text-[var(--text-primary)] tabular-nums">
                        {hoveredCell.count}
                      </strong>
                    </span>
                    <span>
                      Share of Club Total:{' '}
                      <strong className="text-[var(--text-primary)] tabular-nums">
                        {hoveredCell.clubSharePct.toFixed(1)}%
                      </strong>
                    </span>
                    <span>
                      Leading Injury:{' '}
                      <strong className="text-[var(--brand-primary)]">
                        {hoveredCell.topInjury ?? 'None'}
                      </strong>
                    </span>
                  </div>
                </>
              ) : (
                <span className="text-[var(--text-secondary)]">
                  Hover or focus any month-club cell to inspect injury count, club share, and leading injury category.
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </Card>
  );
};
