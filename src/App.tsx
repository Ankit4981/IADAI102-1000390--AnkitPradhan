import React, { useEffect, useMemo, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { DataQualitySummary, GlobalFilters, InjuryRecord, NavPage } from './types/injury';
import { processCsvText } from './utils/dataProcessor';
import { applyGlobalFilters } from './utils/analytics';
import { Layout } from './components/Layout';
import { SettingsModal } from './components/SettingsModal';
import { OverviewPage } from './pages/OverviewPage';
import { InjuryAnalysisPage } from './pages/InjuryAnalysisPage';
import { TeamPerformancePage } from './pages/TeamPerformancePage';
import { PlayerPerformancePage } from './pages/PlayerPerformancePage';
import { RecoveryComebacksPage } from './pages/RecoveryComebacksPage';
import { DataExplorerPage } from './pages/DataExplorerPage';
import { ReportsExportsPage } from './pages/ReportsExportsPage';

const DEFAULT_CSV_URL = './data/player_injuries_impact.csv';

const TouchlineApp: React.FC = () => {
  const [records, setRecords] = useState<InjuryRecord[]>([]);
  const [quality, setQuality] = useState<DataQualitySummary>({
    totalRecords: 0,
    uniquePlayers: 0,
    clubsCount: 0,
    missingValueCells: 0,
    totalCells: 0,
    invalidDatesCount: 0,
    ongoingReturnsCount: 0,
    duplicateRecordsCount: 0,
    validBeforeRatingsCount: 0,
    validAfterRatingsCount: 0,
    recordsWithBothRatings: 0,
    recordsWithPerfDrop: 0,
    completenessPercent: 0,
    anomalies: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [datasetSourceName, setDatasetSourceName] = useState('player_injuries_impact.csv');
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [focusedPlayer, setFocusedPlayer] = useState<string | undefined>(undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const ageBounds = useMemo<[number, number]>(() => {
    const ages = records.map((r) => r.age).filter((a): a is number => a !== null);
    if (ages.length === 0) return [16, 42];
    return [Math.min(...ages), Math.max(...ages)];
  }, [records]);

  const [filters, setFilters] = useState<GlobalFilters>({
    season: 'All',
    club: 'All',
    player: 'All',
    injuryCategory: 'All',
    position: 'All',
    ageRange: [16, 42],
    dateFrom: '',
    dateTo: '',
    excludeDuplicates: false,
  });

  const loadCsvContent = (csvText: string, sourceName: string) => {
    const processed = processCsvText(csvText);
    setRecords(processed.records);
    setQuality(processed.quality);
    setDatasetSourceName(sourceName);
    setLastUpdated(
      new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    );
    const ages = processed.records.map((r) => r.age).filter((a): a is number => a !== null);
    const minAge = ages.length > 0 ? Math.min(...ages) : 16;
    const maxAge = ages.length > 0 ? Math.max(...ages) : 42;
    setFilters((prev) => ({
      ...prev,
      season: 'All',
      club: 'All',
      player: 'All',
      injuryCategory: 'All',
      position: 'All',
      ageRange: [minAge, maxAge],
      dateFrom: '',
      dateTo: '',
    }));
  };

  const fetchDefaultDataset = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(DEFAULT_CSV_URL);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} while loading dataset`);
      }
      const text = await resp.text();
      loadCsvContent(text, 'player_injuries_impact.csv');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load player_injuries_impact.csv'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchDefaultDataset();
  }, []);

  const seasons = useMemo(
    () => Array.from(new Set(records.map((r) => r.season))).filter(Boolean).sort(),
    [records]
  );
  const clubs = useMemo(
    () => Array.from(new Set(records.map((r) => r.club))).filter(Boolean).sort(),
    [records]
  );
  const players = useMemo(
    () => Array.from(new Set(records.map((r) => r.playerName))).filter(Boolean).sort(),
    [records]
  );
  const injuryCategories = useMemo(
    () => Array.from(new Set(records.map((r) => r.injuryCategory))).filter(Boolean).sort(),
    [records]
  );
  const positions = useMemo(
    () => Array.from(new Set(records.map((r) => r.position))).filter(Boolean).sort(),
    [records]
  );

  const filteredRecords = useMemo(
    () => applyGlobalFilters(records, filters),
    [records, filters]
  );

  const handleUpdateFilters = (next: Partial<GlobalFilters>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  };

  const handleResetFilters = () => {
    setFilters((prev) => ({
      season: 'All',
      club: 'All',
      player: 'All',
      injuryCategory: 'All',
      position: 'All',
      ageRange: ageBounds,
      dateFrom: '',
      dateTo: '',
      excludeDuplicates: prev.excludeDuplicates,
    }));
  };

  const handleInspectPlayer = (playerName: string) => {
    setFocusedPlayer(playerName);
    setActivePage('player-performance');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-main)] px-6 text-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[var(--border-subtle)] border-t-[var(--brand-primary)]" />
        <div className="mt-4 text-[14px] font-semibold tracking-[0.1em] text-[var(--text-primary)]">
          TOUCHLINE
        </div>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Cleaning dataset and computing availability metrics…
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-main)] px-6 text-center">
        <div className="max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
            Unable to Load Dataset
          </h2>
          <p className="mt-2 text-[13px] text-[var(--text-secondary)]">{error}</p>
          <button
            type="button"
            onClick={() => void fetchDefaultDataset()}
            className="mt-4 rounded-lg bg-[#173D32] px-4 py-2 text-[13px] font-medium text-white dark:bg-[#A6C7B2] dark:text-[#111916]"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Layout
        activePage={activePage}
        onSelectPage={setActivePage}
        filters={filters}
        onUpdateFilters={handleUpdateFilters}
        onResetFilters={handleResetFilters}
        seasons={seasons}
        clubs={clubs}
        players={players}
        injuryCategories={injuryCategories}
        positions={positions}
        ageBounds={ageBounds}
        filteredCount={filteredRecords.length}
        quality={quality}
        lastUpdated={lastUpdated}
        onOpenSettings={() => setSettingsOpen(true)}
      >
        {activePage === 'overview' && (
          <OverviewPage
            records={filteredRecords}
            onNavigate={setActivePage}
            onInspectPlayer={handleInspectPlayer}
          />
        )}
        {activePage === 'injury-analysis' && (
          <InjuryAnalysisPage
            records={filteredRecords}
            onInspectPlayer={handleInspectPlayer}
          />
        )}
        {activePage === 'team-performance' && (
          <TeamPerformancePage records={filteredRecords} />
        )}
        {activePage === 'player-performance' && (
          <PlayerPerformancePage
            records={filteredRecords}
            initialPlayer={focusedPlayer}
          />
        )}
        {activePage === 'recovery-comebacks' && (
          <RecoveryComebacksPage
            records={filteredRecords}
            onInspectPlayer={handleInspectPlayer}
          />
        )}
        {activePage === 'data-explorer' && (
          <DataExplorerPage records={filteredRecords} quality={quality} />
        )}
        {activePage === 'reports-exports' && (
          <ReportsExportsPage records={filteredRecords} filters={filters} />
        )}
      </Layout>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        excludeDuplicates={filters.excludeDuplicates}
        onToggleDuplicates={(exclude) =>
          handleUpdateFilters({ excludeDuplicates: exclude })
        }
        quality={quality}
        onUploadCsv={(csvText, fileName) => loadCsvContent(csvText, fileName)}
        onResetDataset={() => void fetchDefaultDataset()}
        datasetSourceName={datasetSourceName}
      />
    </>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <TouchlineApp />
    </ThemeProvider>
  );
}

export default App;
