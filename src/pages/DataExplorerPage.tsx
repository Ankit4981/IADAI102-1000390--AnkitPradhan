import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, Search, X } from 'lucide-react';
import { DataQualitySummary, InjuryRecord } from '../types/injury';
import { formatNum, formatSigned } from '../utils/analytics';
import { Card, CardHeader, EmptyState, KPICard } from '../components/UI';

interface DataExplorerPageProps {
  records: InjuryRecord[];
  quality: DataQualitySummary;
}

export const DataExplorerPage: React.FC<DataExplorerPageProps> = ({
  records,
  quality,
}) => {
  const [search, setSearch] = useState('');
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [inspectedRecord, setInspectedRecord] = useState<InjuryRecord | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (onlyFlagged && r.dataQualityFlags.length === 0 && !r.isDuplicate) return false;
      if (!q) return true;
      return (
        r.playerName.toLowerCase().includes(q) ||
        r.club.toLowerCase().includes(q) ||
        r.injuryCategory.toLowerCase().includes(q) ||
        r.season.toLowerCase().includes(q) ||
        r.position.toLowerCase().includes(q)
      );
    });
  }, [records, search, onlyFlagged]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-6">
      {/* Data Quality Panel */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KPICard
          label="Total Records"
          value={String(quality.totalRecords)}
          helper="Raw CSV injury rows"
          accent="brand"
        />
        <KPICard
          label="Data Completeness"
          value={`${quality.completenessPercent.toFixed(1)}%`}
          helper={`${quality.missingValueCells.toLocaleString()} N.A./empty cells`}
        />
        <KPICard
          label="Invalid Dates"
          value={String(quality.invalidDatesCount)}
          helper={`${quality.ongoingReturnsCount} ongoing ("Present")`}
          accent={quality.invalidDatesCount > 0 ? 'gold' : 'default'}
        />
        <KPICard
          label="Duplicate Spells"
          value={String(quality.duplicateRecordsCount)}
          helper="Flagged via player+date key"
        />
        <KPICard
          label="Valid Rating Pairs"
          value={String(quality.recordsWithBothRatings)}
          helper={`${quality.validBeforeRatingsCount} pre / ${quality.validAfterRatingsCount} post match ratings`}
        />
        <KPICard
          label="Valid Drop Index"
          value={String(quality.recordsWithPerfDrop)}
          helper="Pre-injury & missed GD present"
        />
      </div>

      {/* Methodology & Anomaly Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Data Cleaning & Feature Engineering Methodology"
            subtitle="Transparent rules applied to player_injuries_impact.csv."
          />
          <div className="space-y-2.5 p-5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
            <p>
              <strong className="text-[var(--text-primary)]">1. Date Parsing & Validation:</strong>{' '}
              Injury and return strings (including irregular spacing like{' '}
              <code>&quot;Oct 15,2022&quot;</code> and full month names) are parsed to UTC dates.{' '}
              <code>Present</code> returns are marked ongoing, and implausible years (e.g.,{' '}
              <code>0202</code>) or negative spans (return before injury) are flagged and excluded from mean recovery days.
            </p>
            <p>
              <strong className="text-[var(--text-primary)]">2. Match Rating Cleaning:</strong>{' '}
              Substitute indicators such as <code>6(S)</code> are preserved as a flag while extracting the numeric rating. Zero ratings (<code>0</code>) and malformed values (e.g., <code>5..8</code>) are treated as missing and logged rather than skewing averages.
            </p>
            <p>
              <strong className="text-[var(--text-primary)]">3. Label Normalization & Preservation:</strong>{' '}
              Minor typos and casing differences (e.g., <code>acob Ramsey</code>,{' '}
              <code>ack injury</code>, <code>hamstring injury</code> vs{' '}
              <code>Hamstring injury</code>) are normalized for accurate grouping while preserving raw CSV values.
            </p>
            <p>
              <strong className="text-[var(--text-primary)]">4. Analytical Boundaries:</strong>{' '}
              FIFA ratings are kept separate from match ratings. No player ratings are invented during missed matches, no injury severity tiers are fabricated, and descriptive comparisons do not imply causation.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Detected Data Quality Anomalies"
            subtitle={`${quality.anomalies.length} logged row-level cleaning events across the source CSV.`}
          />
          <div className="max-h-[300px] overflow-y-auto">
            {quality.anomalies.length === 0 ? (
              <div className="flex items-center gap-2 p-5 text-[13px] text-[var(--brand-primary)]">
                <CheckCircle2 className="h-4 w-4" />
                No anomalies detected in loaded dataset.
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-[12px]">
                <thead className="sticky top-0 bg-[var(--bg-elevated)] text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  <tr className="border-b border-[var(--border-subtle)]">
                    <th className="px-4 py-2.5">CSV Row</th>
                    <th className="px-4 py-2.5">Player</th>
                    <th className="px-4 py-2.5">Issue Logged</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {quality.anomalies.map((a, idx) => (
                    <tr key={`${a.rowIndex}-${idx}`} className="hover:bg-[var(--bg-elevated)]">
                      <td className="px-4 py-2 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                        #{a.rowIndex}
                      </td>
                      <td className="px-4 py-2 font-medium text-[var(--text-primary)]">
                        {a.player}
                        <div className="text-[10px] text-[var(--text-secondary)]">
                          {a.club} · {a.season}
                        </div>
                      </td>
                      <td className="px-4 py-2 text-[var(--text-secondary)]">{a.issue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>

      {/* Full Searchable Dataset Ledger */}
      <Card>
        <CardHeader
          title="Injury Records Ledger"
          subtitle={`Showing ${filtered.length} filtered records. Click Inspect to view sampled match logs.`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1.5 text-[12px] text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={onlyFlagged}
                  onChange={(e) => {
                    setOnlyFlagged(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#173D32]"
                />
                <span>Flagged rows only</span>
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter player, club, injury…"
                  className="h-8 w-52 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] pl-8 pr-2.5 text-[12px] text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                />
              </div>
            </div>
          }
        />

        {pageRows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No matching rows"
              description="Try clearing your search term or unchecking 'Flagged rows only'."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Club</th>
                    <th className="px-4 py-3">Season</th>
                    <th className="px-4 py-3">Injury</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3 text-right">Days</th>
                    <th className="px-4 py-3 text-right">Drop Index</th>
                    <th className="px-4 py-3 text-right">Rating Δ</th>
                    <th className="px-4 py-3 text-right">Flags</th>
                    <th className="px-4 py-3 text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {pageRows.map((r) => (
                    <tr key={r.id} className="hover:bg-[var(--bg-elevated)]">
                      <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                        {r.playerName}
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {r.position} · Age {r.age ?? 'N/A'}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">{r.club}</td>
                      <td className="px-4 py-2.5 tabular-nums">{r.season}</td>
                      <td className="px-4 py-2.5">{r.injuryCategory}</td>
                      <td className="px-4 py-2.5 text-[11px] text-[var(--text-secondary)]">
                        {r.injuryDateStr} → {r.returnDateStr}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {r.recoveryDays !== null ? `${r.recoveryDays}d` : 'N/A'}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#C4A46B]">
                        {formatSigned(r.performanceDropIndex, 2)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {formatSigned(r.ratingChange, 2)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {r.dataQualityFlags.length > 0 ? (
                          <span
                            title={r.dataQualityFlags.join(' | ')}
                            className="inline-flex items-center gap-1 rounded bg-[#C4A46B]/15 px-1.5 py-0.5 text-[10.5px] font-medium text-[#C4A46B]"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            {r.dataQualityFlags.length}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[var(--text-secondary)]">Clean</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectedRecord(r)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
                        >
                          <Eye className="h-3 w-3" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3 text-[12px] text-[var(--text-secondary)]">
              <span className="tabular-nums">
                Page {currentPage} of {totalPages} ({filtered.length} records)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-md border border-[var(--border-subtle)] px-3 py-1 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-md border border-[var(--border-subtle)] px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Row Detail Modal */}
      {inspectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/45 p-4 pt-12 sm:pt-20"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-lg">
            <div className="flex items-start justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h3 className="text-[17px] font-semibold text-[var(--text-primary)]">
                  {inspectedRecord.playerName} — {inspectedRecord.injuryCategory}
                </h3>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  CSV Row #{inspectedRecord.rowIndex} · {inspectedRecord.club} ·{' '}
                  {inspectedRecord.season} · FIFA {inspectedRecord.fifaRating ?? 'N/A'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedRecord(null)}
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-[12.5px]">
              {inspectedRecord.dataQualityFlags.length > 0 && (
                <div className="rounded-lg border border-[#C4A46B]/40 bg-[#C4A46B]/10 p-3 text-[12px] text-[var(--text-primary)]">
                  <div className="font-semibold text-[#C4A46B]">Cleaning Notes</div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {inspectedRecord.dataQualityFlags.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-center">
                <div>
                  <div className="text-[10.5px] uppercase text-[var(--text-secondary)]">
                    Recovery
                  </div>
                  <div className="mt-0.5 font-semibold tabular-nums">
                    {inspectedRecord.recoveryDays !== null
                      ? `${inspectedRecord.recoveryDays} days`
                      : inspectedRecord.returnDateStr}
                  </div>
                </div>
                <div>
                  <div className="text-[10.5px] uppercase text-[var(--text-secondary)]">
                    Perf Drop Index
                  </div>
                  <div className="mt-0.5 font-semibold tabular-nums text-[#C4A46B]">
                    {formatSigned(inspectedRecord.performanceDropIndex, 2)}
                  </div>
                </div>
                <div>
                  <div className="text-[10.5px] uppercase text-[var(--text-secondary)]">
                    Rating Change
                  </div>
                  <div className="mt-0.5 font-semibold tabular-nums text-[var(--brand-primary)]">
                    {formatSigned(inspectedRecord.ratingChange, 2)}
                  </div>
                </div>
              </div>

              {(
                [
                  ['Before Injury Matches', inspectedRecord.beforeMatches],
                  ['Missed Matches (During Absence)', inspectedRecord.missedMatches],
                  ['After Recovery Matches', inspectedRecord.afterMatches],
                ] as const
              ).map(([title, list]) => (
                <div key={title}>
                  <h4 className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                    {title}
                  </h4>
                  <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)]">
                    <table className="w-full text-left text-[12px]">
                      <thead className="bg-[var(--bg-elevated)] text-[10.5px] uppercase text-[var(--text-secondary)]">
                        <tr>
                          <th className="px-3 py-2">Slot</th>
                          <th className="px-3 py-2">Opposition</th>
                          <th className="px-3 py-2">Result</th>
                          <th className="px-3 py-2 text-right">GD</th>
                          <th className="px-3 py-2 text-right">Player Rating</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {list.map((m) => (
                          <tr key={`${title}-${m.slot}`}>
                            <td className="px-3 py-2 tabular-nums">M{m.slot}</td>
                            <td className="px-3 py-2">{m.opposition ?? 'N.A.'}</td>
                            <td className="px-3 py-2 uppercase">{m.result ?? 'N.A.'}</td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {m.gd !== null ? (m.gd > 0 ? `+${m.gd}` : m.gd) : 'N.A.'}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {m.phase === 'missed'
                                ? '— (Absent)'
                                : m.rating !== null
                                ? `${formatNum(m.rating, 1)}${m.wasSub ? ' (S)' : ''}`
                                : m.rawRating ?? 'N.A.'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
