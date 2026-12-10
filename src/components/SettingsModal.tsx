import React, { useRef } from 'react';
import { Monitor, Moon, RotateCcw, Sun, Upload, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { DataQualitySummary, ThemePreference } from '../types/injury';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  excludeDuplicates: boolean;
  onToggleDuplicates: (exclude: boolean) => void;
  quality: DataQualitySummary;
  onUploadCsv: (csvText: string, fileName: string) => void;
  onResetDataset: () => void;
  datasetSourceName: string;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  excludeDuplicates,
  onToggleDuplicates,
  quality,
  onUploadCsv,
  onResetDataset,
  datasetSourceName,
}) => {
  const { preference, resolvedTheme, setPreference } = useTheme();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const themeOptions: Array<{
    id: ThemePreference;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'light', label: 'Light', icon: <Sun className="h-3.5 w-3.5" /> },
    { id: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" /> },
    { id: 'system', label: 'System', icon: <Monitor className="h-3.5 w-3.5" /> },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCsv(reader.result, file.name);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/45 p-4 pt-12 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-lg">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2
              id="settings-modal-title"
              className="text-[17px] font-semibold text-[var(--text-primary)]"
            >
              Platform Settings
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Appearance, data cleaning rules, and dataset source
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 px-5 py-5">
          {/* Theme */}
          <div>
            <label className="block text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
              Theme Preference
            </label>
            <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
              Active appearance: <span className="font-medium text-[var(--text-primary)]">{resolvedTheme}</span>
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {themeOptions.map((opt) => {
                const active = preference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreference(opt.id)}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors ${
                      active
                        ? 'border-[var(--brand-primary)] bg-[var(--bg-elevated)] text-[var(--brand-primary)]'
                        : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duplicate policy */}
          <div className="flex items-start justify-between gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
            <div>
              <div className="text-[13px] font-medium text-[var(--text-primary)]">
                Exclude Duplicate Injury Spells
              </div>
              <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                Detected {quality.duplicateRecordsCount} duplicate record(s) sharing player, club, injury, and date range.
              </p>
            </div>
            <input
              type="checkbox"
              checked={excludeDuplicates}
              onChange={(e) => onToggleDuplicates(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#173D32]"
              aria-label="Exclude duplicate injury spells"
            />
          </div>

          {/* Dataset source */}
          <div className="rounded-lg border border-[var(--border-subtle)] px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-medium text-[var(--text-primary)]">
                  Active Dataset
                </div>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {datasetSourceName} — {quality.totalRecords} records, {quality.completenessPercent.toFixed(1)}% cell completeness
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
              >
                <Upload className="h-3.5 w-3.5" />
                Load Custom CSV
              </button>
              {datasetSourceName !== 'player_injuries_impact.csv' && (
                <button
                  type="button"
                  onClick={onResetDataset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore Default Dataset
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--border-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#173D32] px-4 py-2 text-[13px] font-medium text-white hover:opacity-95 dark:bg-[#A6C7B2] dark:text-[#111916]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
