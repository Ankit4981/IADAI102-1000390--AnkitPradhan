export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export type NavPage =
  | 'overview'
  | 'injury-analysis'
  | 'team-performance'
  | 'player-performance'
  | 'recovery-comebacks'
  | 'data-explorer'
  | 'reports-exports';

export type MatchResult = 'win' | 'draw' | 'lose';

export interface MatchSample {
  slot: 1 | 2 | 3;
  phase: 'before' | 'missed' | 'after';
  result: MatchResult | null;
  opposition: string | null;
  gd: number | null;
  rawRating: string | null;
  rating: number | null;
  wasSub: boolean;
  ratingIssue: string | null;
}

export interface InjuryRecord {
  id: string;
  rowIndex: number;
  rawName: string;
  playerName: string;
  club: string;
  rawPosition: string;
  position: string;
  age: number | null;
  season: string;
  fifaRating: number | null;
  rawInjury: string;
  injuryCategory: string;
  injuryDateStr: string;
  returnDateStr: string;
  injuryDate: Date | null;
  returnDate: Date | null;
  isOngoingReturn: boolean;
  injuryMonth: string | null;
  injuryMonthIndex: number | null;
  injuryYear: number | null;
  recoveryDays: number | null;
  dateStatus: 'valid' | 'ongoing' | 'invalid_format' | 'invalid_range';
  isDuplicate: boolean;
  beforeMatches: MatchSample[];
  missedMatches: MatchSample[];
  afterMatches: MatchSample[];
  avgRatingBefore: number | null;
  avgRatingAfter: number | null;
  ratingChange: number | null;
  avgGDBefore: number | null;
  avgGDMissed: number | null;
  avgGDAfter: number | null;
  performanceDropIndex: number | null;
  missedWins: number;
  missedDraws: number;
  missedLosses: number;
  hasSufficientRatings: boolean;
  dataQualityFlags: string[];
}

export interface DataQualityAnomaly {
  rowIndex: number;
  player: string;
  club: string;
  season: string;
  issue: string;
}

export interface DataQualitySummary {
  totalRecords: number;
  uniquePlayers: number;
  clubsCount: number;
  missingValueCells: number;
  totalCells: number;
  invalidDatesCount: number;
  ongoingReturnsCount: number;
  duplicateRecordsCount: number;
  validBeforeRatingsCount: number;
  validAfterRatingsCount: number;
  recordsWithBothRatings: number;
  recordsWithPerfDrop: number;
  completenessPercent: number;
  anomalies: DataQualityAnomaly[];
}

export interface GlobalFilters {
  season: string;
  club: string;
  player: string;
  injuryCategory: string;
  position: string;
  ageRange: [number, number];
  dateFrom: string;
  dateTo: string;
  excludeDuplicates: boolean;
}

export interface ComebackEntry {
  rank: number;
  recordId: string;
  playerName: string;
  club: string;
  position: string;
  age: number | null;
  season: string;
  injuryCategory: string;
  recoveryDays: number | null;
  avgRatingBefore: number;
  avgRatingAfter: number;
  ratingChange: number;
  matchesBeforeCount: number;
  matchesAfterCount: number;
}

export interface AutoInsight {
  id: string;
  category: string;
  headline: string;
  detail: string;
  metricValue: string;
}
