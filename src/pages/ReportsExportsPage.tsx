import React, { useMemo, useState } from 'react';
import { Check, FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import { GlobalFilters, InjuryRecord } from '../types/injury';
import {
  computeOverviewKPIs,
  formatSigned,
  generateAutoInsights,
} from '../utils/analytics';
import {
  exportFilteredCSV,
  generatePDFReport,
  ReportType,
} from '../utils/exportUtils';
import { Card, CardHeader, EmptyState } from '../components/UI';

interface ReportsExportsPageProps {
  records: InjuryRecord[];
  filters: GlobalFilters;
}

const REPORT_CARDS: Array<{
  type: ReportType;
  title: string;
  description: string;
  contents: string[];
}> = [
  {
    type: 'executive',
    title: 'Executive Summary Report',
    description:
      'Board-ready briefing covering availability KPIs, top injury performance drops, club standings matrix, and automated insights.',
    contents: [
      '6 Executive KPIs',
      'Top Injuries Performance Drop Bar Chart',
      'Club Performance Summary Table',
      'Automated Analytical Findings & Methodology',
    ],
  },
  {
    type: 'club',
    title: 'Club Performance Report',
    description:
      'Focused squad absence impact report comparing pre-injury goal difference, missed-match outcomes, and Drop Index.',
    contents: [
      'Club Injury & Recovery Metrics',
      'Injury Drop Index Chart',
      'Absence W-D-L Distribution Table',
      'Sample Window Limitations',
    ],
  },
  {
    type: 'injury',
    title: 'Injury Analysis Report',
    description:
      'Epidemiological breakdown of injury frequency, category share, and mean recovery timelines across the active selection.',
    contents: [
      'Most Frequent Injury Categories Chart',
      'Category Frequency & Share Table',
      'Mean Recovery Days per Diagnosis',
      'Clinical Scope & Limitations',
    ],
  },
  {
    type: 'player',
    title: 'Individual Player Report',
    description:
      'Single-player availability dossier with match-by-match pre/post rating timeline and spell history table.',
    contents: [
      'Player Summary KPIs',
      'Before & After Match Rating Line Chart',
      'Full Injury Spell History Table',
      'FIFA vs Match Rating Methodology Note',
    ],
  },
  {
    type: 'recovery',
    title: 'Recovery and Comeback Report',
    description:
      'Post-recovery performance rebound report ranking qualified players by match rating improvement.',
    contents: [
      'Comeback Rebound Bar Chart',
      'Ranked Comeback Leaderboard Table',
      'Pre vs Post Rating Deltas',
      'Exclusion Criteria & Methodology',
    ],
  },
];

export const ReportsExportsPage: React.FC<ReportsExportsPageProps> = ({
  records,
  filters,
}) => {
  const [selectedType, setSelectedType] = useState<ReportType>('executive');
  const [selectedPlayer, setSelectedPlayer] = useState<string>('All');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const players = useMemo(
    () => Array.from(new Set(records.map((r) => r.playerName))).sort((a, b) => a.localeCompare(b)),
    [records]
  );

  const effectivePlayer =
    selectedType === 'player'
      ? selectedPlayer !== 'All' && players.includes(selectedPlayer)
        ? selectedPlayer
        : players[0] ?? 'All'
      : 'All';

  const previewRecords = useMemo(() => {
    if (selectedType === 'player' && effectivePlayer !== 'All') {
      return records.filter((r) => r.playerName === effectivePlayer);
    }
    return records;
  }, [records, selectedType, effectivePlayer]);

  const kpis = useMemo(() => computeOverviewKPIs(previewRecords), [previewRecords]);
  const insights = useMemo(() => generateAutoInsights(previewRecords), [previewRecords]);

  const handleDownloadPdf = () => {
    generatePDFReport({
      reportType: selectedType,
      records,
      filters,
      selectedPlayer: effectivePlayer,
    });
    setStatusMessage(
      `Generated ${REPORT_CARDS.find((r) => r.type === selectedType)?.title} PDF (${previewRecords.length} records).`
    );
  };

  const handleDownloadCsv = () => {
    exportFilteredCSV(previewRecords);
    setStatusMessage(`Exported ${previewRecords.length} filtered records to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Report Type Selector */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {REPORT_CARDS.map((card) => {
          const active = selectedType === card.type;
          return (
            <button
              key={card.type}
              type="button"
              onClick={() => setSelectedType(card.type)}
              className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                active
                  ? 'border-[var(--brand-primary)] bg-[var(--bg-elevated)] ring-1 ring-[var(--brand-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <FileText
                    className={`h-4 w-4 ${
                      active ? 'text-[var(--brand-primary)]' : 'text-[var(--text-secondary)]'
                    }`}
                  />
                  {active && (
                    <span className="rounded bg-[#173D32] px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-[#A6C7B2] dark:text-[#111916]">
                      Selected
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-[14px] font-semibold text-[var(--text-primary)]">
                  {card.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                  {card.description}
                </p>
              </div>
              <ul className="mt-3 space-y-1 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-secondary)]">
                {card.contents.map((c) => (
                  <li key={c} className="flex items-center gap-1.5">
                    <Check className="h-3 w-3 shrink-0 text-[var(--brand-primary)]" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      {/* Export Controls + Live Editorial Preview */}
      {records.length === 0 ? (
        <EmptyState
          title="No records available to export"
          description="Broaden your global filters before generating a PDF report or CSV export."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Action Panel */}
          <Card className="p-5">
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Export Configuration
            </h3>
            <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
              Reports inherit your active global filters (Season: {filters.season}, Club: {filters.club}).
            </p>

            <div className="mt-4 space-y-4">
              {selectedType === 'player' && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    Target Player for Dossier
                  </label>
                  <select
                    aria-label="Select player for PDF report"
                    value={effectivePlayer}
                    onChange={(e) => setSelectedPlayer(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px] font-medium"
                  >
                    {players.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-[12px]">
                <div className="flex justify-between py-1">
                  <span className="text-[var(--text-secondary)]">Report Template</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {REPORT_CARDS.find((r) => r.type === selectedType)?.title}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[var(--text-secondary)]">Records Included</span>
                  <span className="font-semibold tabular-nums text-[var(--brand-primary)]">
                    {previewRecords.length}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[var(--text-secondary)]">Active Season</span>
                  <span className="font-medium">{filters.season}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[var(--text-secondary)]">Active Club</span>
                  <span className="font-medium">{filters.club}</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#173D32] px-4 py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#A6C7B2] dark:text-[#111916]"
                >
                  <FileDown className="h-4 w-4" />
                  Download PDF Report
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Download Filtered CSV
                </button>
              </div>

              {statusMessage && (
                <div className="rounded-lg border border-[var(--brand-primary)]/30 bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[12px] text-[var(--brand-primary)]">
                  {statusMessage}
                </div>
              )}
            </div>
          </Card>

          {/* Editorial Preview Sheet */}
          <Card className="lg:col-span-2">
            <CardHeader
              title="Live Report Content Preview"
              subtitle="Calculated summary metrics and observations that will appear in your downloaded PDF."
            />
            <div className="p-6">
              <div className="rounded-lg border border-[#E3E9E3] bg-[#FFFFFF] p-6 text-[#252D29] shadow-sm">
                <div className="border-l-4 border-[#173D32] pl-3">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                    TOUCHLINE · EDITORIAL BRIEFING
                  </div>
                  <h4 className="mt-1 text-[20px] font-semibold text-[#252D29]">
                    {REPORT_CARDS.find((r) => r.type === selectedType)?.title}
                    {selectedType === 'player' && effectivePlayer !== 'All'
                      ? `: ${effectivePlayer}`
                      : ''}
                  </h4>
                  <p className="mt-0.5 text-[11px] text-[#78847D]">
                    Season: {filters.season} | Club: {filters.club} | Sample: {previewRecords.length} records
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    ['Injury Records', String(kpis.totalRecords)],
                    ['Unique Players', String(kpis.uniquePlayers)],
                    ['Avg Recovery', kpis.avgRecoveryDays !== null ? `${kpis.avgRecoveryDays.toFixed(1)}d` : 'N/A'],
                    ['Perf Drop Index', formatSigned(kpis.avgPerformanceDrop, 2)],
                    ['Rating Change', formatSigned(kpis.avgRatingChange, 2)],
                    ['Clubs Analysed', String(kpis.clubsAnalysed)],
                  ].map(([lbl, val]) => (
                    <div
                      key={lbl}
                      className="rounded-md border border-[#E3E9E3] bg-[#F8FAF7] px-3 py-2"
                    >
                      <div className="text-[10px] uppercase tracking-[0.05em] text-[#78847D]">
                        {lbl}
                      </div>
                      <div className="mt-0.5 text-[16px] font-semibold text-[#173D32] tabular-nums">
                        {val}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5">
                  <div className="text-[12px] font-semibold text-[#173D32]">
                    Calculated Findings Included
                  </div>
                  <ul className="mt-2 space-y-1.5 text-[12px] text-[#252D29]">
                    {insights.slice(0, 4).map((ins) => (
                      <li key={ins.id}>
                        <strong className="font-semibold">{ins.headline}:</strong> {ins.detail}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 rounded-md border border-[#E3E9E3] bg-[#F3F5F1] p-3 text-[11px] text-[#78847D]">
                  <strong className="text-[#173D32]">Methodology & Limitations:</strong>{' '}
                  Performance Drop Index = Avg GD Before Injury − Avg GD During Absence. Match samples cover up to 3 matches per phase; zero/malformed ratings excluded; FIFA ratings and match ratings kept distinct.
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
