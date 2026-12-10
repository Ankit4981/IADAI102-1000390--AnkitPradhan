import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GlobalFilters, InjuryRecord } from '../types/injury';
import {
  computeClubSummaries,
  computeComebackLeaderboard,
  computeOverviewKPIs,
  computeTopInjuryPerformanceDrops,
  formatNum,
  formatSigned,
  generateAutoInsights,
  meanStrict,
} from './analytics';

export type ReportType =
  | 'executive'
  | 'club'
  | 'injury'
  | 'player'
  | 'recovery';

export function exportFilteredCSV(records: InjuryRecord[], filename = 'touchline-filtered-injuries.csv') {
  const headers = [
    'Player',
    'Club',
    'Position',
    'Age',
    'Season',
    'FIFA Rating',
    'Injury Category',
    'Raw Injury',
    'Date of Injury',
    'Date of Return',
    'Recovery Days',
    'Date Status',
    'Is Duplicate',
    'Avg Rating Before',
    'Avg Rating After',
    'Rating Change',
    'Avg GD Before',
    'Avg GD Missed',
    'Avg GD After',
    'Performance Drop Index',
    'Missed Wins',
    'Missed Draws',
    'Missed Losses',
  ];

  const escapeCsv = (val: string | number | boolean | null | undefined) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((r) => [
    r.playerName,
    r.club,
    r.position,
    r.age,
    r.season,
    r.fifaRating,
    r.injuryCategory,
    r.rawInjury,
    r.injuryDateStr,
    r.returnDateStr,
    r.recoveryDays,
    r.dateStatus,
    r.isDuplicate,
    r.avgRatingBefore !== null ? r.avgRatingBefore.toFixed(2) : '',
    r.avgRatingAfter !== null ? r.avgRatingAfter.toFixed(2) : '',
    r.ratingChange !== null ? r.ratingChange.toFixed(2) : '',
    r.avgGDBefore !== null ? r.avgGDBefore.toFixed(2) : '',
    r.avgGDMissed !== null ? r.avgGDMissed.toFixed(2) : '',
    r.avgGDAfter !== null ? r.avgGDAfter.toFixed(2) : '',
    r.performanceDropIndex !== null ? r.performanceDropIndex.toFixed(2) : '',
    r.missedWins,
    r.missedDraws,
    r.missedLosses,
  ]);

  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map((row) => row.map(escapeCsv).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// High-DPI offscreen canvas chart helper for crisp PDF chart embedding
function renderHorizontalBarChartToDataUrl(
  title: string,
  items: Array<{ label: string; value: number; subLabel?: string }>,
  unitSuffix = ''
): string {
  const width = 960;
  const rowH = 38;
  const topPad = 56;
  const bottomPad = 24;
  const height = Math.max(240, topPad + items.length * rowH + bottomPad);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#E3E9E3';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  ctx.fillStyle = '#173D32';
  ctx.font = '600 20px Inter, system-ui, sans-serif';
  ctx.fillText(title, 24, 34);

  const labelW = 280;
  const rightPad = 110;
  const barAreaW = width - labelW - rightPad - 24;
  const maxAbs = Math.max(0.5, ...items.map((i) => Math.abs(i.value)));

  items.forEach((item, idx) => {
    const y = topPad + idx * rowH;
    ctx.fillStyle = '#252D29';
    ctx.font = '500 15px Inter, system-ui, sans-serif';
    const clipped =
      item.label.length > 32 ? `${item.label.slice(0, 30)}…` : item.label;
    ctx.fillText(clipped, 24, y + 22);

    // Track
    ctx.fillStyle = '#F3F5F1';
    ctx.fillRect(labelW, y + 6, barAreaW, 20);

    const ratio = Math.min(1, Math.max(0, Math.abs(item.value) / maxAbs));
    const barW = Math.max(4, ratio * barAreaW);
    ctx.fillStyle = item.value >= 0 ? '#173D32' : '#9E4742';
    ctx.fillRect(labelW, y + 6, barW, 20);

    ctx.fillStyle = '#252D29';
    ctx.font = '600 14px Inter, system-ui, sans-serif';
    const valStr = `${item.value > 0 ? '+' : ''}${item.value.toFixed(2)}${unitSuffix}${item.subLabel ? ` (${item.subLabel})` : ''}`;
    ctx.fillText(valStr, labelW + barAreaW + 12, y + 21);
  });

  return canvas.toDataURL('image/png');
}

function renderPlayerLineChartToDataUrl(
  title: string,
  points: Array<{ label: string; rating: number; phase: 'before' | 'after' }>
): string {
  const width = 960;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#E3E9E3';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  ctx.fillStyle = '#173D32';
  ctx.font = '600 20px Inter, system-ui, sans-serif';
  ctx.fillText(title, 24, 34);

  if (points.length === 0) {
    ctx.fillStyle = '#78847D';
    ctx.font = '500 16px Inter, system-ui, sans-serif';
    ctx.fillText('Insufficient match rating points for timeline rendering.', 24, 160);
    return canvas.toDataURL('image/png');
  }

  const padL = 64;
  const padR = 40;
  const padT = 60;
  const padB = 54;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const minY = 4;
  const maxY = 10;

  // Grid lines
  ctx.strokeStyle = '#E3E9E3';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#78847D';
  ctx.font = '500 13px Inter, system-ui, sans-serif';
  for (let yVal = minY; yVal <= maxY; yVal += 1) {
    const y = padT + plotH - ((yVal - minY) / (maxY - minY)) * plotH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillText(yVal.toFixed(0), 28, y + 4);
  }

  const xStep = points.length > 1 ? plotW / (points.length - 1) : plotW / 2;

  // Connect lines within phase or across gap with dashed
  for (let i = 0; i < points.length - 1; i += 1) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const x1 = padL + (points.length > 1 ? i * xStep : plotW / 2);
    const y1 = padT + plotH - ((p1.rating - minY) / (maxY - minY)) * plotH;
    const x2 = padL + (i + 1) * xStep;
    const y2 = padT + plotH - ((p2.rating - minY) / (maxY - minY)) * plotH;

    ctx.save();
    if (p1.phase !== p2.phase) {
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#C4A46B';
    } else {
      ctx.strokeStyle = '#173D32';
    }
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  // Markers & labels
  points.forEach((p, i) => {
    const x = padL + (points.length > 1 ? i * xStep : plotW / 2);
    const y = padT + plotH - ((p.rating - minY) / (maxY - minY)) * plotH;
    ctx.fillStyle = p.phase === 'before' ? '#8FA99A' : '#173D32';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#252D29';
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillText(p.rating.toFixed(1), x - 10, y - 12);

    ctx.fillStyle = '#78847D';
    ctx.font = '500 12px Inter, system-ui, sans-serif';
    ctx.fillText(p.label, x - 24, height - 20);
  });

  return canvas.toDataURL('image/png');
}

export interface PDFReportOptions {
  reportType: ReportType;
  records: InjuryRecord[];
  filters: GlobalFilters;
  selectedPlayer?: string;
}

const REPORT_TITLES: Record<ReportType, string> = {
  executive: 'Executive Summary Report',
  club: 'Club Performance Report',
  injury: 'Injury Analysis Report',
  player: 'Individual Player Report',
  recovery: 'Recovery and Comeback Report',
};

export function generatePDFReport(options: PDFReportOptions) {
  const { reportType, records, filters, selectedPlayer } = options;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentW = pageW - margin * 2;
  const generatedAt = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const targetRecords =
    reportType === 'player' && selectedPlayer && selectedPlayer !== 'All'
      ? records.filter((r) => r.playerName === selectedPlayer)
      : records;

  const kpis = computeOverviewKPIs(targetRecords);
  const insights = generateAutoInsights(targetRecords);

  // Header band
  doc.setFillColor(243, 245, 241); // #F3F5F1
  doc.rect(0, 0, pageW, 106, 'F');

  doc.setFillColor(23, 61, 50); // #173D32
  doc.rect(margin, 28, 6, 48, 'F');

  doc.setTextColor(23, 61, 50);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TOUCHLINE  |  PLAYER INJURIES & TEAM PERFORMANCE INTELLIGENCE', margin + 16, 39);

  doc.setTextColor(37, 45, 41); // #252D29
  doc.setFontSize(20);
  const titleText =
    reportType === 'player' && selectedPlayer && selectedPlayer !== 'All'
      ? `${REPORT_TITLES[reportType]}: ${selectedPlayer}`
      : REPORT_TITLES[reportType];
  doc.text(titleText, margin + 16, 64);

  doc.setTextColor(120, 132, 125); // #78847D
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Generated: ${generatedAt}   |   Season: ${filters.season}   |   Club: ${filters.club}   |   Records: ${targetRecords.length}`,
    margin + 16,
    84
  );

  let cursorY = 128;

  // Executive Summary paragraph
  doc.setTextColor(23, 61, 50);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Executive Summary', margin, cursorY);
  cursorY += 16;

  doc.setTextColor(37, 45, 41);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const summaryLines = doc.splitTextToSize(
    `This ${REPORT_TITLES[reportType].toLowerCase()} synthesizes ${targetRecords.length} injury records across ${kpis.uniquePlayers} unique player${kpis.uniquePlayers === 1 ? '' : 's'} and ${kpis.clubsAnalysed} club${kpis.clubsAnalysed === 1 ? '' : 's'}. Under the active filters (Season: ${filters.season}, Club: ${filters.club}), average valid recovery duration is ${formatNum(kpis.avgRecoveryDays, 1)} days, average Team Performance Drop Index is ${formatSigned(kpis.avgPerformanceDrop, 2)} goal difference, and average post-recovery match rating change is ${formatSigned(kpis.avgRatingChange, 2)}.`,
    contentW
  );
  doc.text(summaryLines, margin, cursorY);
  cursorY += summaryLines.length * 13 + 12;

  // KPI Strip (6 metrics in 3x2 grid)
  const kpiBoxes = [
    { label: 'Injury Records', value: String(kpis.totalRecords) },
    { label: 'Unique Players', value: String(kpis.uniquePlayers) },
    { label: 'Clubs Analysed', value: String(kpis.clubsAnalysed) },
    { label: 'Avg Recovery Days', value: kpis.avgRecoveryDays !== null ? `${kpis.avgRecoveryDays.toFixed(1)}d` : 'N/A' },
    { label: 'Avg Perf Drop Index', value: formatSigned(kpis.avgPerformanceDrop, 2) },
    { label: 'Avg Rating Change', value: formatSigned(kpis.avgRatingChange, 2) },
  ];

  const boxW = (contentW - 20) / 3;
  const boxH = 44;
  kpiBoxes.forEach((box, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = margin + col * (boxW + 10);
    const y = cursorY + row * (boxH + 8);
    doc.setDrawColor(227, 233, 227);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, boxW, boxH, 4, 4, 'FD');

    doc.setTextColor(120, 132, 125);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(box.label.toUpperCase(), x + 10, y + 15);

    doc.setTextColor(23, 61, 50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(box.value, x + 10, y + 34);
  });

  cursorY += 2 * (boxH + 8) + 16;

  // Report-specific chart + table
  if (reportType === 'executive' || reportType === 'club') {
    const topDrops = computeTopInjuryPerformanceDrops(targetRecords, 8, 1);
    if (topDrops.length > 0) {
      const chartImg = renderHorizontalBarChartToDataUrl(
        'Top Injury Categories by Team Performance Drop Index',
        topDrops.map((d) => ({
          label: d.injuryCategory,
          value: d.avgDrop,
          subLabel: `n=${d.count}`,
        })),
        ' GD'
      );
      const imgH = 190;
      doc.addImage(chartImg, 'PNG', margin, cursorY, contentW, imgH);
      cursorY += imgH + 14;
    }

    const clubs = computeClubSummaries(targetRecords);
    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Club', 'Injuries', 'Players', 'Avg Days', 'GD Before', 'GD Missed', 'Drop Index', 'Absence W-D-L']],
      body: clubs.map((c) => [
        c.club,
        String(c.totalInjuries),
        String(c.uniquePlayers),
        formatNum(c.avgRecoveryDays, 1),
        formatSigned(c.avgGDBefore, 2),
        formatSigned(c.avgGDMissed, 2),
        formatSigned(c.avgPerfDrop, 2),
        `${c.missedWins}-${c.missedDraws}-${c.missedLosses}`,
      ]),
      styles: { fontSize: 8.5, cellPadding: 5, textColor: [37, 45, 41] },
      headStyles: { fillColor: [23, 61, 50], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 247] },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  } else if (reportType === 'injury') {
    const byInjury = new Map<string, InjuryRecord[]>();
    for (const r of targetRecords) {
      const arr = byInjury.get(r.injuryCategory) ?? [];
      arr.push(r);
      byInjury.set(r.injuryCategory, arr);
    }
    const sortedInj = Array.from(byInjury.entries())
      .map(([cat, list]) => ({
        cat,
        count: list.length,
        avgDays: meanStrict(list.map((i) => i.recoveryDays)),
        avgDrop: meanStrict(list.map((i) => i.performanceDropIndex)),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    const chartImg = renderHorizontalBarChartToDataUrl(
      'Most Frequent Injury Categories (Record Count)',
      sortedInj.slice(0, 8).map((i) => ({
        label: i.cat,
        value: i.count,
        subLabel: i.avgDays !== null ? `${i.avgDays.toFixed(0)}d avg` : 'no return date',
      }))
    );
    const imgH = 190;
    doc.addImage(chartImg, 'PNG', margin, cursorY, contentW, imgH);
    cursorY += imgH + 14;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Injury Category', 'Records', 'Share (%)', 'Avg Recovery Days', 'Avg Perf Drop']],
      body: sortedInj.map((i) => [
        i.cat,
        String(i.count),
        `${((i.count / Math.max(1, targetRecords.length)) * 100).toFixed(1)}%`,
        formatNum(i.avgDays, 1),
        formatSigned(i.avgDrop, 2),
      ]),
      styles: { fontSize: 8.5, cellPadding: 5, textColor: [37, 45, 41] },
      headStyles: { fillColor: [23, 61, 50], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 247] },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  } else if (reportType === 'player') {
    const firstSpell = targetRecords[0];
    const timelinePoints: Array<{ label: string; rating: number; phase: 'before' | 'after' }> = [];
    if (firstSpell) {
      firstSpell.beforeMatches.forEach((m, idx) => {
        if (m.rating !== null) {
          timelinePoints.push({ label: `Pre M${idx + 1}`, rating: m.rating, phase: 'before' });
        }
      });
      firstSpell.afterMatches.forEach((m, idx) => {
        if (m.rating !== null) {
          timelinePoints.push({ label: `Post M${idx + 1}`, rating: m.rating, phase: 'after' });
        }
      });
    }
    const chartImg = renderPlayerLineChartToDataUrl(
      firstSpell
        ? `Match Rating Timeline: ${firstSpell.playerName} (${firstSpell.injuryCategory}, ${firstSpell.season})`
        : 'Player Performance Timeline',
      timelinePoints
    );
    const imgH = 170;
    doc.addImage(chartImg, 'PNG', margin, cursorY, contentW, imgH);
    cursorY += imgH + 14;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Season', 'Club', 'Injury', 'Injured', 'Return', 'Days', 'Pre Rtg', 'Post Rtg', 'Delta']],
      body: targetRecords.map((r) => [
        r.season,
        r.club,
        r.injuryCategory,
        r.injuryDateStr,
        r.returnDateStr,
        r.recoveryDays !== null ? String(r.recoveryDays) : 'N/A',
        formatNum(r.avgRatingBefore, 2),
        formatNum(r.avgRatingAfter, 2),
        formatSigned(r.ratingChange, 2),
      ]),
      styles: { fontSize: 8, cellPadding: 4.5, textColor: [37, 45, 41] },
      headStyles: { fillColor: [23, 61, 50], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 247] },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  } else if (reportType === 'recovery') {
    const leaderboard = computeComebackLeaderboard(targetRecords);
    if (leaderboard.length > 0) {
      const chartImg = renderHorizontalBarChartToDataUrl(
        'Top Post-Recovery Rating Improvements',
        leaderboard.slice(0, 8).map((c) => ({
          label: `${c.playerName} (${c.club})`,
          value: c.ratingChange,
          subLabel: `${c.avgRatingBefore.toFixed(2)}→${c.avgRatingAfter.toFixed(2)}`,
        }))
      );
      const imgH = 190;
      doc.addImage(chartImg, 'PNG', margin, cursorY, contentW, imgH);
      cursorY += imgH + 14;
    }

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Rank', 'Player', 'Club', 'Injury', 'Days', 'Pre Rtg', 'Post Rtg', 'Change']],
      body: leaderboard.slice(0, 20).map((c) => [
        `#${c.rank}`,
        c.playerName,
        c.club,
        c.injuryCategory,
        c.recoveryDays !== null ? `${c.recoveryDays}d` : 'N/A',
        c.avgRatingBefore.toFixed(2),
        c.avgRatingAfter.toFixed(2),
        formatSigned(c.ratingChange, 2),
      ]),
      styles: { fontSize: 8.5, cellPadding: 5, textColor: [37, 45, 41] },
      headStyles: { fillColor: [23, 61, 50], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 247] },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  }

  // Analytical Findings + Methodology & Limitations on new space or new page
  if (cursorY > pageH - 220) {
    doc.addPage();
    cursorY = 50;
  }

  if (insights.length > 0) {
    doc.setTextColor(23, 61, 50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Key Analytical Findings', margin, cursorY);
    cursorY += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(37, 45, 41);
    insights.slice(0, 6).forEach((ins) => {
      if (cursorY > pageH - 90) {
        doc.addPage();
        cursorY = 50;
      }
      const line = doc.splitTextToSize(`• ${ins.headline}: ${ins.detail}`, contentW);
      doc.text(line, margin, cursorY);
      cursorY += line.length * 12 + 4;
    });
    cursorY += 10;
  }

  if (cursorY > pageH - 135) {
    doc.addPage();
    cursorY = 50;
  }

  doc.setDrawColor(227, 233, 227);
  doc.setFillColor(248, 250, 247);
  doc.roundedRect(margin, cursorY, contentW, 108, 4, 4, 'FD');

  doc.setTextColor(23, 61, 50);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Methodology & Data Limitations', margin + 12, cursorY + 18);

  doc.setTextColor(80, 90, 84);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const methodText = doc.splitTextToSize(
    'Team Performance Drop Index = Average Goal Difference Before Injury − Average Goal Difference During Absence (positive values indicate a GD decline during sampled absence matches). Match samples cover up to 3 matches per phase and do not represent full-season records. Substitute rating suffixes like "6(S)" are parsed numerically; zero ratings and malformed entries (e.g., "5..8") are treated as missing. FIFA rating (video-game overall) and match player ratings are kept strictly separate. Descriptive comparisons do not imply medical or tactical causation, and the dataset contains no clinical severity grades.',
    contentW - 24
  );
  doc.text(methodText, margin + 12, cursorY + 34);

  // Page numbering footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p += 1) {
    doc.setPage(p);
    doc.setFontSize(8.5);
    doc.setTextColor(120, 132, 125);
    doc.text('TOUCHLINE Analytics Platform — Confidential Club Intelligence', margin, pageH - 22);
    doc.text(`Page ${p} of ${pageCount}`, pageW - margin - 52, pageH - 22);
  }

  const safeName = `touchline-${reportType}-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(safeName);
}
