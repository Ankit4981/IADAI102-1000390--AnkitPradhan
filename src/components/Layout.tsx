import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUp,
  Award,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  FileDown,
  Filter,
  LayoutDashboard,
  Menu,
  Monitor,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  getElementViewportRect,
  getScrollMetrics,
  smoothScrollToElement,
  smoothScrollToProgress,
  smoothScrollToTop,
  subscribeScroll,
} from '../utils/scrollHelper';
import {
  DataQualitySummary,
  GlobalFilters,
  NavPage,
  ThemePreference,
} from '../types/injury';

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Executive summary of player availability, recovery timelines, and team impact.',
    icon: LayoutDashboard,
  },
  {
    id: 'injury-analysis',
    label: 'Injury Analysis',
    description: 'Seasonal, monthly, positional, and club-level injury clusters and recovery spans.',
    icon: Activity,
  },
  {
    id: 'team-performance',
    label: 'Team Performance',
    description: 'Goal difference shift before injury vs during absence across sampled matches.',
    icon: BarChart3,
  },
  {
    id: 'player-performance',
    label: 'Player Performance',
    description: 'Individual player match rating timelines, spell logs, and head-to-head comparison.',
    icon: UserCheck,
  },
  {
    id: 'recovery-comebacks',
    label: 'Recovery & Comebacks',
    description: 'Post-recovery match rating rebounds ranked across qualified injury spells.',
    icon: Award,
  },
  {
    id: 'data-explorer',
    label: 'Data Explorer',
    description: 'Full searchable dataset ledger, anomaly diagnostics, and cleaning methodology.',
    icon: Database,
  },
  {
    id: 'reports-exports',
    label: 'Reports & Exports',
    description: 'Generate editorial PDF intelligence reports and filtered CSV data extracts.',
    icon: FileDown,
  },
];

interface LayoutProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  filters: GlobalFilters;
  onUpdateFilters: (next: Partial<GlobalFilters>) => void;
  onResetFilters: () => void;
  seasons: string[];
  clubs: string[];
  players: string[];
  injuryCategories: string[];
  positions: string[];
  ageBounds: [number, number];
  filteredCount: number;
  quality: DataQualitySummary;
  lastUpdated: string;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activePage,
  onSelectPage,
  filters,
  onUpdateFilters,
  onResetFilters,
  seasons,
  clubs,
  players,
  injuryCategories,
  positions,
  ageBounds,
  filteredCount,
  quality,
  lastUpdated,
  onOpenSettings,
  children,
}) => {
  const { preference, setPreference } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [canScroll, setCanScroll] = useState(false);
  const [isParentHost, setIsParentHost] = useState(false);
  const [sections, setSections] = useState<Array<{ title: string; el: HTMLElement }>>([]);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [scrollMenuOpen, setScrollMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);

  const scanSections = useCallback(() => {
    const container = mainRef.current;
    if (!container) return;
    const headings = Array.from(container.querySelectorAll('h3'));
    const next: Array<{ title: string; el: HTMLElement }> = [];
    for (const h of headings) {
      const title = h.textContent?.trim() ?? '';
      if (!title || h.offsetParent === null) continue;
      const target = (h.closest('.scroll-reveal-card') as HTMLElement | null) ?? h;
      if (!next.some((item) => item.el === target)) {
        next.push({ title, el: target });
      }
    }
    setSections(next);
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(scanSections);
    const timer = window.setTimeout(scanSections, 450);
    const observer =
      typeof MutationObserver !== 'undefined' && mainRef.current
        ? new MutationObserver(() => scanSections())
        : null;
    if (observer && mainRef.current) {
      observer.observe(mainRef.current, { childList: true, subtree: true });
    }
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [activePage, filteredCount, scanSections]);

  useEffect(() => {
    const handleScroll = () => {
      const metrics = getScrollMetrics();
      setScrollProgress(metrics.progressPct);
      setShowBackToTop(metrics.scrollTop > 220);
      setCanScroll(metrics.maxScroll > 140);
      setIsParentHost(metrics.isParentHost);

      if (sections.length > 0) {
        let currentIdx = 0;
        for (let i = 0; i < sections.length; i += 1) {
          const { top } = getElementViewportRect(sections[i].el);
          if (top <= 180) {
            currentIdx = i;
          }
        }
        setActiveSectionIdx(currentIdx);
      }
    };
    handleScroll();
    return subscribeScroll(handleScroll);
  }, [sections]);

  useEffect(() => {
    smoothScrollToTop();
    setScrollProgress(0);
    setScrollMenuOpen(false);
    setActiveSectionIdx(0);
  }, [activePage]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];

  const hasActiveFilters =
    filters.season !== 'All' ||
    filters.club !== 'All' ||
    filters.player !== 'All' ||
    filters.injuryCategory !== 'All' ||
    filters.position !== 'All' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '' ||
    filters.ageRange[0] !== ageBounds[0] ||
    filters.ageRange[1] !== ageBounds[1];

  const showDateRange =
    activePage === 'overview' ||
    activePage === 'injury-analysis' ||
    activePage === 'team-performance' ||
    activePage === 'data-explorer' ||
    activePage === 'reports-exports';

  const themeButtons: Array<{ id: ThemePreference; label: string; icon: React.ReactNode }> = [
    { id: 'light', label: 'Light', icon: <Sun className="h-3.5 w-3.5" /> },
    { id: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" /> },
    { id: 'system', label: 'Sys', icon: <Monitor className="h-3.5 w-3.5" /> },
  ];

  const SidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col">
      <div>
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <button
            type="button"
            onClick={() => {
              onSelectPage('overview');
              if (isMobile) setMobileNavOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#173D32] text-white dark:bg-[#A6C7B2] dark:text-[#111916]">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path d="M3 12h4l3-7 4 14 3-7h4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            {(!collapsed || isMobile) && (
              <div className="leading-none">
                <div className="text-[14px] font-semibold tracking-[0.14em] text-[var(--text-primary)]">
                  TOUCHLINE
                </div>
                <div className="mt-1 text-[10px] font-medium tracking-[0.04em] text-[var(--text-secondary)]">
                  Availability Intelligence
                </div>
              </div>
            )}
          </button>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] lg:inline-flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation links */}
        <nav className="space-y-1 px-2.5 py-3" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectPage(item.id);
                  if (isMobile) setMobileNavOpen(false);
                }}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--brand-primary)] ring-1 ring-inset ring-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:translate-x-0.5 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[var(--brand-primary)] transition-all duration-200"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[var(--brand-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar footer */}
      <div className="border-t border-[var(--border-subtle)] p-3 space-y-2.5">
        {(!collapsed || isMobile) && (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-[11px]">
            <div className="flex items-center justify-between font-medium text-[var(--text-primary)]">
              <span>Dataset Active</span>
              <span className="text-[#C4A46B] tabular-nums">{quality.totalRecords} rows</span>
            </div>
            <div className="mt-1 text-[var(--text-secondary)]">
              {quality.clubsCount} clubs · {quality.uniquePlayers} players
            </div>
            <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
              Updated: {lastUpdated}
            </div>
          </div>
        )}

        {/* Theme switcher */}
        <div
          className={`grid gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] p-1 ${
            collapsed && !isMobile ? 'grid-cols-1' : 'grid-cols-3'
          }`}
          role="group"
          aria-label="Theme preference"
        >
          {themeButtons.map((btn) => {
            const active = preference === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setPreference(btn.id)}
                title={`Theme: ${btn.label}`}
                className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[var(--bg-card)] text-[var(--brand-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {btn.icon}
                {(!collapsed || isMobile) && <span>{btn.label}</span>}
              </button>
            );
          })}
        </div>

        {/* Settings button */}
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            if (isMobile) setMobileNavOpen(false);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          title="Settings"
        >
          <Settings className="h-3.5 w-3.5 shrink-0" />
          {(!collapsed || isMobile) && <span>Settings</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-card)] transition-all duration-200 lg:block ${
          collapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        <div className="lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto">
          {SidebarContent(false)}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-card)]">
            {SidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Main Header */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-sm">
          <div className="mx-auto max-w-[1440px] px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  className="mt-0.5 rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div key={activePage} className="animate-header-swap">
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[26px]">
                      {currentNav.label}
                    </h1>
                    <span className="hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums sm:inline-flex">
                      {filteredCount} / {quality.totalRecords} records
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                    {currentNav.description}
                  </p>
                </div>
              </div>

              {/* Quick Global Controls */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Season */}
                <select
                  aria-label="Global season filter"
                  value={filters.season}
                  onChange={(e) => onUpdateFilters({ season: e.target.value })}
                  className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[12px] font-medium text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                >
                  <option value="All">All Seasons</option>
                  {seasons.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                {/* Club */}
                <select
                  aria-label="Global club filter"
                  value={filters.club}
                  onChange={(e) => onUpdateFilters({ club: e.target.value })}
                  className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[12px] font-medium text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                >
                  <option value="All">All Clubs</option>
                  {clubs.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                {/* More Filters toggle */}
                <button
                  type="button"
                  onClick={() => setAdvancedFiltersOpen((p) => !p)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium transition-colors ${
                    advancedFiltersOpen || hasActiveFilters
                      ? 'border-[var(--brand-primary)] bg-[var(--bg-elevated)] text-[var(--brand-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Filter className="h-3.5 w-3.5" />
                  <span>Filters</span>
                </button>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    title="Reset all filters"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}

                {/* Export shortcut */}
                <button
                  type="button"
                  onClick={() => onSelectPage('reports-exports')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#173D32] px-3.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-[#A6C7B2] dark:text-[#111916]"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Export Report</span>
                </button>
              </div>
            </div>

            {/* Expandable Advanced Global Filters */}
            {advancedFiltersOpen && (
              <div className="animate-drawer-reveal mt-3 grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Player
                  </label>
                  <select
                    value={filters.player}
                    onChange={(e) => onUpdateFilters({ player: e.target.value })}
                    className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12px] text-[var(--text-primary)]"
                  >
                    <option value="All">All Players</option>
                    {players.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Injury Category
                  </label>
                  <select
                    value={filters.injuryCategory}
                    onChange={(e) => onUpdateFilters({ injuryCategory: e.target.value })}
                    className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12px] text-[var(--text-primary)]"
                  >
                    <option value="All">All Injuries</option>
                    {injuryCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Position
                  </label>
                  <select
                    value={filters.position}
                    onChange={(e) => onUpdateFilters({ position: e.target.value })}
                    className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 text-[12px] text-[var(--text-primary)]"
                  >
                    <option value="All">All Positions</option>
                    {positions.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Age Range ({filters.ageRange[0]}–{filters.ageRange[1]} yrs)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={ageBounds[0]}
                      max={filters.ageRange[1]}
                      value={filters.ageRange[0]}
                      onChange={(e) =>
                        onUpdateFilters({
                          ageRange: [
                            Math.max(ageBounds[0], Number(e.target.value) || ageBounds[0]),
                            filters.ageRange[1],
                          ],
                        })
                      }
                      className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2 text-[12px] tabular-nums"
                      aria-label="Minimum age"
                    />
                    <span className="text-[11px] text-[var(--text-secondary)]">to</span>
                    <input
                      type="number"
                      min={filters.ageRange[0]}
                      max={ageBounds[1]}
                      value={filters.ageRange[1]}
                      onChange={(e) =>
                        onUpdateFilters({
                          ageRange: [
                            filters.ageRange[0],
                            Math.min(ageBounds[1], Number(e.target.value) || ageBounds[1]),
                          ],
                        })
                      }
                      className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2 text-[12px] tabular-nums"
                      aria-label="Maximum age"
                    />
                  </div>
                </div>

                {showDateRange && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                      Injury Date Range
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        value={filters.dateFrom}
                        onChange={(e) => onUpdateFilters({ dateFrom: e.target.value })}
                        className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2 text-[11px]"
                        aria-label="Date from"
                      />
                      <input
                        type="date"
                        value={filters.dateTo}
                        onChange={(e) => onUpdateFilters({ dateTo: e.target.value })}
                        className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2 text-[11px]"
                        aria-label="Date to"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          {/* Interactive Mirror Scroll Progress Bar */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Page scroll progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(scrollProgress)}
            title="Click anywhere along the bar to jump"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width > 0) {
                smoothScrollToProgress((e.clientX - rect.left) / rect.width);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Home') smoothScrollToTop();
              if (e.key === 'End') smoothScrollToProgress(1);
            }}
            className="group relative h-[3px] w-full cursor-pointer bg-[var(--border-subtle)]/40 transition-[height] duration-200 hover:h-[5px]"
          >
            <div
              className="mirror-progress-fill relative h-full rounded-r-full transition-[width] duration-150 ease-out"
              style={{ width: `${scrollProgress}%` }}
            >
              {scrollProgress > 1 && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-[#C4A46B] opacity-0 shadow-[0_0_8px_#C4A46B] transition-opacity group-hover:opacity-100"
                />
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main ref={mainRef} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div key={activePage} className="animate-tab-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Interactive Mirror-Glass Scroll Dock */}
      {!isParentHost && canScroll && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
          {scrollMenuOpen && sections.length > 1 && (
            <div
              role="region"
              aria-label="Page sections navigator"
              className="mirror-glass-dock animate-drawer-reveal w-[270px] rounded-2xl border border-[var(--border-subtle)] p-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between px-2 py-1">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                  Jump to Section
                </span>
                <span className="rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--brand-primary)]">
                  {Math.round(scrollProgress)}%
                </span>
              </div>
              <div className="max-h-[240px] space-y-1 overflow-y-auto pr-0.5">
                {sections.map((sec, idx) => {
                  const isCurrent = idx === activeSectionIdx;
                  return (
                    <button
                      key={`${sec.title}-${idx}`}
                      type="button"
                      onClick={() => {
                        smoothScrollToElement(sec.el);
                        setScrollMenuOpen(false);
                      }}
                      className={`group flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-all ${
                        isCurrent
                          ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--brand-primary)] ring-1 ring-inset ring-[var(--border-subtle)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full transition-transform ${
                          isCurrent
                            ? 'scale-110 bg-gradient-to-tr from-[var(--brand-primary)] to-[#C4A46B] shadow-[0_0_6px_rgba(196,164,107,0.65)]'
                            : 'bg-[var(--border-subtle)] group-hover:bg-[var(--brand-secondary)]'
                        }`}
                      />
                      <span className="truncate">{sec.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mirror-glass-dock flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] p-1.5">
            {sections.length > 1 && (
              <button
                type="button"
                onClick={() => setScrollMenuOpen((prev) => !prev)}
                aria-expanded={scrollMenuOpen}
                aria-label="Toggle section jump navigator"
                title="Browse page sections"
                className={`flex h-9 items-center gap-2 rounded-full px-3 text-[11.5px] font-medium transition-colors ${
                  scrollMenuOpen
                    ? 'bg-[var(--bg-elevated)] text-[var(--brand-primary)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/80'
                }`}
              >
                <Compass className="h-3.5 w-3.5 shrink-0 text-[#C4A46B]" />
                <span className="hidden max-w-[140px] truncate sm:inline">
                  {sections[activeSectionIdx]?.title ?? 'Sections'}
                </span>
                <span className="rounded-full bg-[var(--bg-main)]/80 px-1.5 py-0.5 text-[10px] tabular-nums text-[var(--text-secondary)]">
                  {activeSectionIdx + 1}/{sections.length}
                </span>
              </button>
            )}

            {sections.length > 1 && activeSectionIdx < sections.length - 1 && (
              <button
                type="button"
                onClick={() => smoothScrollToElement(sections[activeSectionIdx + 1].el)}
                aria-label="Scroll to next section"
                title={`Next: ${sections[activeSectionIdx + 1].title}`}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--brand-primary)]"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={smoothScrollToTop}
              aria-label={`Scroll back to top (${Math.round(scrollProgress)}% read)`}
              title={`Back to top · ${Math.round(scrollProgress)}%`}
              className="group relative flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-200 hover:-translate-y-0.5 active:scale-95"
            >
              <svg
                viewBox="0 0 36 36"
                className="absolute inset-0 h-9 w-9 -rotate-90"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="touchlineScrollRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--brand-primary)" />
                    <stop offset="100%" stopColor="#C4A46B" />
                  </linearGradient>
                </defs>
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="url(#touchlineScrollRingGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="94.25"
                  strokeDashoffset={94.25 - (94.25 * scrollProgress) / 100}
                  className="transition-[stroke-dashoffset] duration-150 ease-out"
                />
              </svg>
              {showBackToTop ? (
                <ArrowUp className="relative h-3.5 w-3.5 text-[var(--brand-primary)] transition-transform group-hover:-translate-y-0.5" />
              ) : (
                <span className="relative text-[9.5px] font-semibold tabular-nums text-[var(--text-secondary)]">
                  {Math.round(scrollProgress)}%
                </span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
