import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { InjuryRecord } from '../../types/injury';
import { computeTopInjuryPerformanceDrops } from '../../utils/analytics';
import { Card, CardHeader, ChartTooltipCard, EmptyState } from '../UI';

interface TopInjuryDropBarChartProps {
  records: InjuryRecord[];
  badge?: string;
}

export const TopInjuryDropBarChart: React.FC<TopInjuryDropBarChartProps> = ({
  records,
  badge,
}) => {
  const { resolvedTheme } = useTheme();
  const [minSample, setMinSample] = useState<1 | 2 | 3>(1);

  const data = useMemo(
    () => computeTopInjuryPerformanceDrops(records, 10, minSample),
    [records, minSample]
  );

  const isDark = resolvedTheme === 'dark';
  const gridColor = isDark ? '#2B3931' : '#E3E9E3';
  const tickColor = isDark ? '#9EADA3' : '#78847D';
  const primaryGreen = isDark ? '#A6C7B2' : '#173D32';
  const secondaryGreen = isDark ? '#779A86' : '#8FA99A';
  const mutedNegative = isDark ? '#D9827C' : '#9E4742';

  return (
    <Card>
      <CardHeader
        title="Top 10 Injuries with Highest Team Performance Drop"
        subtitle="Ranked by average Performance Drop Index (Pre-Injury GD − Absence GD). Positive values indicate GD decline during absence."
        badge={badge}
        action={
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] p-0.5 text-[11px] font-medium">
            {([1, 2, 3] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setMinSample(n)}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  minSample === n
                    ? 'bg-[var(--bg-card)] text-[var(--brand-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {n === 1 ? 'All (n≥1)' : `n≥${n}`}
              </button>
            ))}
          </div>
        }
      />

      <div className="p-5">
        {data.length === 0 ? (
          <EmptyState
            title="No qualifying injury categories"
            description="Adjust the minimum sample threshold or global filters to view injury-associated goal difference drops."
          />
        ) : (
          <div className="h-[370px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 8, right: 56, left: 12, bottom: 8 }}
              >
                <CartesianGrid
                  stroke={gridColor}
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                  tickFormatter={(v: number) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1))}
                />
                <YAxis
                  type="category"
                  dataKey="injuryCategory"
                  width={175}
                  tick={{ fill: isDark ? '#EDF3EE' : '#252D29', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val: string) =>
                    val.length > 24 ? `${val.slice(0, 22)}…` : val
                  }
                />
                <ReferenceLine x={0} stroke={tickColor} strokeOpacity={0.6} />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(166,199,178,0.06)' : 'rgba(23,61,50,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof data)[number];
                    return (
                      <ChartTooltipCard
                        title={item.injuryCategory}
                        rows={[
                          {
                            label: 'Perf Drop Index',
                            value: `${item.avgDrop > 0 ? '+' : ''}${item.avgDrop.toFixed(2)} GD`,
                            highlight: true,
                          },
                          {
                            label: 'Pre-Injury Avg GD',
                            value: `${item.avgGDBefore > 0 ? '+' : ''}${item.avgGDBefore.toFixed(2)}`,
                          },
                          {
                            label: 'Absence Avg GD',
                            value: `${item.avgGDMissed > 0 ? '+' : ''}${item.avgGDMissed.toFixed(2)}`,
                          },
                          {
                            label: 'Sampled Spells',
                            value: `${item.count}`,
                          },
                          {
                            label: 'Avg Recovery',
                            value:
                              item.avgRecoveryDays !== null
                                ? `${item.avgRecoveryDays.toFixed(1)} days`
                                : 'N/A',
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Bar dataKey="avgDrop" radius={[0, 5, 5, 0]} barSize={22}>
                  {data.map((entry, idx) => (
                    <Cell
                      key={entry.injuryCategory}
                      fill={
                        entry.avgDrop < 0
                          ? mutedNegative
                          : idx < 3
                          ? primaryGreen
                          : secondaryGreen
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="avgDrop"
                    position="right"
                    formatter={(val: number) =>
                      `${val > 0 ? '+' : ''}${Number(val).toFixed(2)}`
                    }
                    style={{
                      fill: isDark ? '#EDF3EE' : '#252D29',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Card>
  );
};
