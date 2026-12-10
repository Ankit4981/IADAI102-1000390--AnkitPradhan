import Papa from 'papaparse';
import {
  DataQualityAnomaly,
  DataQualitySummary,
  InjuryRecord,
  MatchResult,
  MatchSample,
} from '../types/injury';

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const PLAYER_NAME_FIXES: Record<string, string> = {
  'acob Ramsey': 'Jacob Ramsey',
  'Harry winks': 'Harry Winks',
  'Christiano Ronaldo': 'Cristiano Ronaldo',
  'Donny Van De Beek': 'Donny van de Beek',
  'Pierre Emile Hojberg': 'Pierre-Emile Højbjerg',
  'Rodrigo Bentacur': 'Rodrigo Bentancur',
  'Samman Ghoddos': 'Saman Ghoddos',
  'Joel Pereria': 'Joel Pereira',
  'Scott McToMinay': 'Scott McTominay',
};

const INJURY_FIXES: Record<string, string> = {
  'ack injury': 'Back injury',
  'unknown injur': 'Unknown injury',
  'unknown injury': 'Unknown injury',
  'ill': 'Illness',
  'Ill': 'Illness',
  'cold': 'Cold',
  'concussion': 'Concussion',
  'bruise': 'Bruise',
  'infection': 'Infection',
  'depression': 'Depression',
  'malaria': 'Malaria',
  'minor knock': 'Minor knock',
  'muscular problems': 'Muscular problems',
  'abdominal problems': 'Abdominal problems',
  'head injury': 'Head injury',
  'knee surgery': 'Knee surgery',
  'knee injury': 'Knee injury',
  'knee problems': 'Knee problems',
  'toe injury': 'Toe injury',
  'hamstring strain': 'Hamstring strain',
  'hamstring injury': 'Hamstring injury',
  'calf injury': 'Calf injury',
  'calf strain': 'Calf strain',
  'ankle injury': 'Ankle injury',
  'ankle sprain': 'Ankle sprain',
  'groin injury': 'Groin injury',
  'groin strain': 'Groin strain',
  'groin surgery': 'Groin surgery',
  'groin problems': 'Groin problems',
  'shoulder injury': 'Shoulder injury',
  'chest injury': 'Chest injury',
  'back injury': 'Back injury',
  'hip injury': 'Hip injury',
  'foot injury': 'Foot injury',
  'broken foot': 'Broken foot',
  'broken ankle': 'Broken ankle',
  'broken toe': 'Broken toe',
  'broken fibula': 'Broken fibula',
  'muscle injury': 'Muscle injury',
  'muscle strain': 'Muscle strain',
  'muscle fatigue': 'Muscle fatigue',
  'thigh problems': 'Thigh problems',
  'hairline fracture': 'Hairline fracture',
  'meniscus injury': 'Meniscus injury',
  'leg injury': 'Leg injury',
  'neck injury': 'Neck injury',
  'adductor injury': 'Adductor injury',
  'adductor pain': 'Adductor pain',
  'cruciate ligament surgery': 'Cruciate ligament surgery',
  'cruciate ligament tear': 'Cruciate ligament tear',
  'stress reaction of the bone': 'Stress reaction of the bone',
  'abdominal muscle strain': 'Abdominal muscle strain',
  'appendectomy and calf injury': 'Appendectomy and calf injury',
  'fitness and broken cheekbone': 'Fitness and broken cheekbone',
  'groin surgery and elbow injury': 'Groin surgery and elbow injury',
  'hamstring injury, archilles tendon rupture and inner ligament injury':
    'Hamstring, Achilles rupture & inner ligament injury',
};

const POSITION_FIXES: Record<string, string> = {
  'left winger': 'Left Winger',
  'right winger': 'Right Winger',
  'center back': 'Center Back',
  'left back': 'Left Back',
  'right back': 'Right Back',
  'defensive midfielder': 'Defensive Midfielder',
  'central midfielder': 'Central Midfielder',
  'attacking midfielder': 'Attacking Midfielder',
  'right midfielder': 'Right Midfielder',
  'left midfielder': 'Left Midfielder',
  'center forward': 'Center Forward',
  goalkeeper: 'Goalkeeper',
};

function cleanString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function isMissingToken(val: string): boolean {
  const normalized = val.trim().toLowerCase();
  return normalized === '' || normalized === 'n.a.' || normalized === 'na' || normalized === 'nan' || normalized === 'null';
}

function normalizePlayerName(raw: string): { name: string; fixed: boolean } {
  const trimmed = raw.trim();
  if (PLAYER_NAME_FIXES[trimmed]) {
    return { name: PLAYER_NAME_FIXES[trimmed], fixed: true };
  }
  return { name: trimmed, fixed: false };
}

function normalizePosition(raw: string): string {
  const trimmed = raw.trim();
  const key = trimmed.toLowerCase();
  return POSITION_FIXES[key] ?? trimmed;
}

function normalizeInjury(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Unspecified';
  const lower = trimmed.toLowerCase();
  if (INJURY_FIXES[lower]) return INJURY_FIXES[lower];
  if (INJURY_FIXES[trimmed]) return INJURY_FIXES[trimmed];
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function parseNumberStrict(raw: string): number | null {
  if (isMissingToken(raw)) return null;
  if (!/^-?\d+(\.\d+)?$/.test(raw.trim())) return null;
  const num = Number(raw.trim());
  return Number.isFinite(num) ? num : null;
}

function getResultGdIssue(result: MatchResult | null, gd: number | null): string | null {
  if (result === null || gd === null) return null;
  if (result === 'win' && gd <= 0) return `Result "win" conflicts with GD ${gd}`;
  if (result === 'lose' && gd >= 0) return `Result "lose" conflicts with GD ${gd}`;
  if (result === 'draw' && gd !== 0) return `Result "draw" conflicts with GD ${gd}`;
  return null;
}

function parseMatchResult(raw: string): MatchResult | null {
  if (isMissingToken(raw)) return null;
  const lower = raw.trim().toLowerCase();
  if (lower === 'win' || lower === 'draw' || lower === 'lose') return lower;
  return null;
}

function parsePlayerRating(raw: string): {
  rating: number | null;
  wasSub: boolean;
  issue: string | null;
} {
  if (isMissingToken(raw)) {
    return { rating: null, wasSub: false, issue: null };
  }
  const trimmed = raw.trim();
  const wasSub = /\(s\)$/i.test(trimmed);
  const numericPart = trimmed.replace(/\(s\)$/i, '').trim();

  if (!/^\d+(\.\d+)?$/.test(numericPart)) {
    return {
      rating: null,
      wasSub,
      issue: `Malformed player rating "${trimmed}" excluded`,
    };
  }

  const parsed = Number(numericPart);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 10) {
    return {
      rating: null,
      wasSub,
      issue:
        parsed === 0
          ? `Zero rating "${trimmed}" treated as unrated/missing`
          : `Out-of-range rating "${trimmed}" excluded`,
    };
  }

  return { rating: parsed, wasSub, issue: null };
}

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function parseDatasetDate(raw: string): { date: Date | null; issue: string | null } {
  const trimmed = raw.trim();
  if (isMissingToken(trimmed)) {
    return { date: null, issue: 'Missing date' };
  }

  // Handles formats like "Nov 9, 2019", "Oct 15,2022", "January 4, 2023", "Mar 7, 0202"
  const match = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2})\s*,\s*(\d{1,4})$/);
  if (!match) {
    return { date: null, issue: `Unrecognized date format "${trimmed}"` };
  }

  const monthIdx = MONTH_MAP[match[1].toLowerCase()];
  const day = Number(match[2]);
  const year = Number(match[3]);

  if (monthIdx === undefined || day < 1 || day > 31) {
    return { date: null, issue: `Invalid calendar date "${trimmed}"` };
  }

  if (year < 2015 || year > 2026) {
    return { date: null, issue: `Implausible year in date "${trimmed}"` };
  }

  const d = new Date(Date.UTC(year, monthIdx, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== monthIdx ||
    d.getUTCDate() !== day
  ) {
    return { date: null, issue: `Non-existent calendar date "${trimmed}"` };
  }

  return { date: d, issue: null };
}

function mean(nums: Array<number | null>): number | null {
  const valid = nums.filter((n): n is number => n !== null && Number.isFinite(n));
  if (valid.length === 0) return null;
  const sum = valid.reduce((acc, v) => acc + v, 0);
  return sum / valid.length;
}

export function processCsvText(csvText: string): {
  records: InjuryRecord[];
  quality: DataQualitySummary;
} {
  const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
  });

  const rows = parsed.data;
  const anomalies: DataQualityAnomaly[] = [];
  let missingValueCells = 0;
  let totalCells = 0;
  let invalidDatesCount = 0;
  let ongoingReturnsCount = 0;
  let duplicateRecordsCount = 0;
  let validBeforeRatingsCount = 0;
  let validAfterRatingsCount = 0;

  const seenFingerprints = new Set<string>();

  const records: InjuryRecord[] = rows.map((row, idx) => {
    const rowNumber = idx + 2; // 1-based CSV line including header
    const flags: string[] = [];

    const keys = Object.keys(row);
    for (const k of keys) {
      totalCells += 1;
      if (isMissingToken(cleanString(row[k]))) {
        missingValueCells += 1;
      }
    }

    const rawName = cleanString(row['Name']);
    const { name: playerName, fixed: nameFixed } = normalizePlayerName(rawName);
    if (nameFixed) {
      const msg = `Normalized player name "${rawName}" → "${playerName}"`;
      flags.push(msg);
      anomalies.push({
        rowIndex: rowNumber,
        player: playerName,
        club: cleanString(row['Team Name']),
        season: cleanString(row['Season']),
        issue: msg,
      });
    }

    const club = cleanString(row['Team Name']);
    const rawPosition = cleanString(row['Position']);
    const position = normalizePosition(rawPosition);
    const age = parseNumberStrict(cleanString(row['Age']));
    const season = cleanString(row['Season']);
    const fifaRating = parseNumberStrict(cleanString(row['FIFA rating']));
    const rawInjury = cleanString(row['Injury']);
    const injuryCategory = normalizeInjury(rawInjury);

    const injuryDateStr = cleanString(row['Date of Injury']);
    const returnDateStr = cleanString(row['Date of return']);

    const parsedInjuryDate = parseDatasetDate(injuryDateStr);
    const isOngoingReturn = returnDateStr.toLowerCase() === 'present';
    const parsedReturnDate = isOngoingReturn
      ? { date: null, issue: null }
      : parseDatasetDate(returnDateStr);

    if (isOngoingReturn) {
      ongoingReturnsCount += 1;
      flags.push('Ongoing absence ("Present" return date)');
    }

    let dateStatus: InjuryRecord['dateStatus'] = isOngoingReturn ? 'ongoing' : 'valid';
    let recoveryDays: number | null = null;

    if (parsedInjuryDate.issue || (!isOngoingReturn && parsedReturnDate.issue)) {
      dateStatus = 'invalid_format';
      invalidDatesCount += 1;
      const issue = [parsedInjuryDate.issue, parsedReturnDate.issue]
        .filter(Boolean)
        .join('; ');
      flags.push(issue);
      anomalies.push({
        rowIndex: rowNumber,
        player: playerName,
        club,
        season,
        issue,
      });
    } else if (parsedInjuryDate.date && parsedReturnDate.date) {
      const diffMs = parsedReturnDate.date.getTime() - parsedInjuryDate.date.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays < 0) {
        dateStatus = 'invalid_range';
        invalidDatesCount += 1;
        const issue = `Return date (${returnDateStr}) precedes injury date (${injuryDateStr})`;
        flags.push(issue);
        anomalies.push({
          rowIndex: rowNumber,
          player: playerName,
          club,
          season,
          issue,
        });
      } else {
        recoveryDays = diffDays;
      }
    }

    const fingerprint = `${playerName.toLowerCase()}|${club.toLowerCase()}|${injuryCategory.toLowerCase()}|${injuryDateStr.toLowerCase()}|${returnDateStr.toLowerCase()}`;
    const isDuplicate = seenFingerprints.has(fingerprint);
    if (isDuplicate) {
      duplicateRecordsCount += 1;
      const issue = `Duplicate injury spell (${injuryCategory}, ${injuryDateStr} – ${returnDateStr})`;
      flags.push(issue);
      anomalies.push({
        rowIndex: rowNumber,
        player: playerName,
        club,
        season,
        issue,
      });
    } else {
      seenFingerprints.add(fingerprint);
    }

    const parsePhaseMatches = (
      phase: 'before' | 'missed' | 'after'
    ): MatchSample[] => {
      const colSuffix =
        phase === 'before'
          ? 'before_injury'
          : phase === 'missed'
          ? 'missed_match'
          : 'after_injury';
      const label =
        phase === 'before' ? 'Before' : phase === 'missed' ? 'Missed' : 'After';

      return ([1, 2, 3] as const).map((slot) => {
        const result = parseMatchResult(
          cleanString(row[`Match${slot}_${colSuffix}_Result`])
        );
        const oppRaw = cleanString(row[`Match${slot}_${colSuffix}_Opposition`]);
        const opposition = isMissingToken(oppRaw) ? null : oppRaw;
        const gd = parseNumberStrict(
          cleanString(row[`Match${slot}_${colSuffix}_GD`])
        );

        const gdIssue = getResultGdIssue(result, gd);
        if (gdIssue) {
          flags.push(`${label} M${slot}: ${gdIssue}`);
          anomalies.push({
            rowIndex: rowNumber,
            player: playerName,
            club,
            season,
            issue: `${label} Match ${slot}: ${gdIssue}`,
          });
        }

        if (phase === 'missed') {
          return {
            slot,
            phase,
            result,
            opposition,
            gd,
            rawRating: null,
            rating: null,
            wasSub: false,
            ratingIssue: null,
          };
        }

        const rawRating = cleanString(
          row[`Match${slot}_${colSuffix}_Player_rating`]
        );
        const parsedRating = parsePlayerRating(rawRating);
        if (parsedRating.rating !== null) {
          if (phase === 'before') validBeforeRatingsCount += 1;
          else validAfterRatingsCount += 1;
        }
        if (parsedRating.issue) {
          flags.push(`${label} M${slot}: ${parsedRating.issue}`);
          anomalies.push({
            rowIndex: rowNumber,
            player: playerName,
            club,
            season,
            issue: `${label} Match ${slot}: ${parsedRating.issue}`,
          });
        }

        return {
          slot,
          phase,
          result,
          opposition,
          gd,
          rawRating: isMissingToken(rawRating) ? null : rawRating,
          rating: parsedRating.rating,
          wasSub: parsedRating.wasSub,
          ratingIssue: parsedRating.issue,
        };
      });
    };

    const beforeMatches = parsePhaseMatches('before');
    const missedMatches = parsePhaseMatches('missed');
    const afterMatches = parsePhaseMatches('after');

    const avgRatingBefore = mean(beforeMatches.map((m) => m.rating));
    const avgRatingAfter = mean(afterMatches.map((m) => m.rating));
    const ratingChange =
      avgRatingBefore !== null && avgRatingAfter !== null
        ? avgRatingAfter - avgRatingBefore
        : null;

    const avgGDBefore = mean(beforeMatches.map((m) => m.gd));
    const avgGDMissed = mean(missedMatches.map((m) => m.gd));
    const avgGDAfter = mean(afterMatches.map((m) => m.gd));

    const performanceDropIndex =
      avgGDBefore !== null && avgGDMissed !== null ? avgGDBefore - avgGDMissed : null;

    let missedWins = 0;
    let missedDraws = 0;
    let missedLosses = 0;
    for (const m of missedMatches) {
      if (m.result === 'win') missedWins += 1;
      else if (m.result === 'draw') missedDraws += 1;
      else if (m.result === 'lose') missedLosses += 1;
    }

    const injuryMonthIndex = parsedInjuryDate.date
      ? parsedInjuryDate.date.getUTCMonth()
      : null;
    const injuryMonth =
      injuryMonthIndex !== null ? MONTHS_SHORT[injuryMonthIndex] : null;
    const injuryYear = parsedInjuryDate.date
      ? parsedInjuryDate.date.getUTCFullYear()
      : null;

    return {
      id: `rec-${idx + 1}`,
      rowIndex: rowNumber,
      rawName,
      playerName,
      club,
      rawPosition,
      position,
      age,
      season,
      fifaRating,
      rawInjury,
      injuryCategory,
      injuryDateStr,
      returnDateStr,
      injuryDate: parsedInjuryDate.date,
      returnDate: parsedReturnDate.date,
      isOngoingReturn,
      injuryMonth,
      injuryMonthIndex,
      injuryYear,
      recoveryDays,
      dateStatus,
      isDuplicate,
      beforeMatches,
      missedMatches,
      afterMatches,
      avgRatingBefore,
      avgRatingAfter,
      ratingChange,
      avgGDBefore,
      avgGDMissed,
      avgGDAfter,
      performanceDropIndex,
      missedWins,
      missedDraws,
      missedLosses,
      hasSufficientRatings: avgRatingBefore !== null && avgRatingAfter !== null,
      dataQualityFlags: flags,
    };
  });

  const uniquePlayers = new Set(records.map((r) => r.playerName)).size;
  const clubsCount = new Set(records.map((r) => r.club)).size;
  const recordsWithBothRatings = records.filter((r) => r.hasSufficientRatings).length;
  const recordsWithPerfDrop = records.filter((r) => r.performanceDropIndex !== null).length;
  const completenessPercent =
    totalCells > 0 ? ((totalCells - missingValueCells) / totalCells) * 100 : 0;

  return {
    records,
    quality: {
      totalRecords: records.length,
      uniquePlayers,
      clubsCount,
      missingValueCells,
      totalCells,
      invalidDatesCount,
      ongoingReturnsCount,
      duplicateRecordsCount,
      validBeforeRatingsCount,
      validAfterRatingsCount,
      recordsWithBothRatings,
      recordsWithPerfDrop,
      completenessPercent,
      anomalies,
    },
  };
}
