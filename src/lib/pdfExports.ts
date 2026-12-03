import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PublicTournamentSnapshot } from '../services/tournamentApi.ts';
import type { GroupCode } from '../types/player.ts';
import {
  buildChampionCertificateData,
  buildGroupFixturesRows,
  buildGroupLeaderboardList,
  buildKnockoutBracketExportRows,
  buildMatchScoreSheets,
  buildOverallLeaderboardRows,
  buildPlayerRegistrationRows,
  buildVerifiedTournamentResults,
  extractReportMetadata,
  type TournamentReportMetadata,
} from './reportExportData.ts';

const BRAND_NAVY: [number, number, number] = [20, 36, 58]; // #14243A
const BRAND_NAVY_DEEP: [number, number, number] = [11, 21, 35]; // #0B1523
const BRAND_GOLD: [number, number, number] = [215, 166, 66]; // #D7A642
const BRAND_GOLD_SOFT: [number, number, number] = [251, 246, 232];
const BRAND_IVORY: [number, number, number] = [252, 250, 245];
const TEXT_DARK: [number, number, number] = [32, 40, 51];
const TEXT_MUTED: [number, number, number] = [82, 96, 113];
const BORDER_SUBTLE: [number, number, number] = [216, 223, 232];
const SURFACE_ALT: [number, number, number] = [245, 247, 250];

/**
 * Draws the official geometric QUAD AI emblem (4-quadrant AI neural chess crest)
 * in crisp vector coordinates suitable for high-DPI print output.
 */
function drawQuadAiLogoVector(
  doc: jsPDF,
  x: number,
  y: number,
  size: number,
  mode: 'dark-bg' | 'light-bg' = 'dark-bg',
): void {
  const half = size / 2;
  const pad = size * 0.14;
  const inner = (size - pad * 3) / 2;

  // Outer shield/emblem box
  doc.setFillColor(...BRAND_NAVY_DEEP);
  doc.setDrawColor(...BRAND_GOLD);
  doc.setLineWidth(size * 0.045);
  doc.roundedRect(x, y, size, size, size * 0.16, size * 0.16, 'FD');

  // Four quadrant tiles representing QUAD AI + 2x2 chessboard geometry
  doc.setFillColor(...BRAND_GOLD);
  doc.rect(x + pad, y + pad, inner, inner, 'F');
  doc.rect(x + pad * 2 + inner, y + pad * 2 + inner, inner, inner, 'F');

  doc.setFillColor(255, 255, 255);
  doc.rect(x + pad * 2 + inner, y + pad, inner, inner, 'F');
  doc.rect(x + pad, y + pad * 2 + inner, inner, inner, 'F');

  // Center crown/rook diamond node
  doc.setFillColor(...BRAND_NAVY);
  doc.circle(x + half, y + half, size * 0.14, 'F');
  doc.setFillColor(...BRAND_GOLD);
  doc.circle(x + half, y + half, size * 0.065, 'F');

  // Wordmark beside emblem
  const textX = x + size + size * 0.35;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(10, size * 0.95));
  if (mode === 'dark-bg') {
    doc.setTextColor(255, 255, 255);
  } else {
    doc.setTextColor(...BRAND_NAVY);
  }
  doc.text('QUAD AI', textX, y + size * 0.56);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(Math.max(6.5, size * 0.42));
  doc.setTextColor(...BRAND_GOLD);
  doc.text('CHESS CHAMPIONSHIP', textX, y + size * 0.92);
}

function addDocumentMasthead(
  doc: jsPDF,
  meta: TournamentReportMetadata,
  reportTitle: string,
  subtitle: string,
): number {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top Navy Masthead Band
  doc.setFillColor(...BRAND_NAVY);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Gold accent strip
  doc.setFillColor(...BRAND_GOLD);
  doc.rect(0, 28, pageWidth, 1.2, 'F');

  // Official Quad AI Logo
  drawQuadAiLogoVector(doc, 14, 6.5, 13.5, 'dark-bg');

  // Right-aligned tournament metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(meta.tournamentTitle, pageWidth - 14, 11.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(210, 220, 234);
  doc.text(
    `Date: ${meta.eventDateLabel}  |  Venue: ${meta.venue}`,
    pageWidth - 14,
    17.5,
    { align: 'right' },
  );
  doc.setTextColor(...BRAND_GOLD);
  doc.text(
    `${meta.tagline}  ·  Generated ${meta.generatedAtLabel}`,
    pageWidth - 14,
    23,
    { align: 'right' },
  );

  // Report Heading block below masthead
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...BRAND_NAVY);
  doc.text(reportTitle, 14, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(subtitle, 14, 43.5);

  return 49;
}

function addPageFooters(doc: jsPDF, meta: TournamentReportMetadata): void {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...BORDER_SUBTLE);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      `${meta.tournamentTitle}  ·  Official Verified Tournament Report`,
      14,
      pageHeight - 7,
    );
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - 14, pageHeight - 7, {
      align: 'right',
    });
  }
}

function getLastTableFinalY(doc: jsPDF, fallback: number): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallback;
}

export function createPlayerRegistrationPdf(
  snapshot: PublicTournamentSnapshot | null,
): jsPDF {
  const meta = extractReportMetadata(snapshot);
  const rows = buildPlayerRegistrationRows(snapshot);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const startY = addDocumentMasthead(
    doc,
    meta,
    'Official Player Registration Roster',
    `16 Tournament Slots across Groups A–D  ·  Registered: ${meta.registeredPlayersCount}/${meta.totalSlots}`,
  );

  autoTable(doc, {
    startY,
    margin: { left: 14, right: 14, bottom: 18 },
    head: [['Slot', 'Group', 'Seed', 'Student ID', 'Player Name', 'Registration', 'Status']],
    body: rows.map((r) => [
      `#${String(r.slotNumber).padStart(2, '0')}`,
      `Group ${r.groupCode}`,
      `Seed ${r.seedNumber}`,
      r.studentId,
      r.fullName,
      r.registrationState,
      r.qualificationStatus,
    ]),
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.8,
      textColor: TEXT_DARK,
      lineColor: BORDER_SUBTLE,
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: BRAND_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: SURFACE_ALT,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { halign: 'center', cellWidth: 20 },
      2: { halign: 'center', cellWidth: 16 },
      3: { cellWidth: 28 },
      5: { halign: 'center', cellWidth: 24 },
      6: { halign: 'center', cellWidth: 26 },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 5) {
        if (data.cell.raw === 'Open Slot') {
          data.cell.styles.textColor = TEXT_MUTED;
        } else {
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  addPageFooters(doc, meta);
  return doc;
}

export function createGroupFixturesPdf(
  snapshot: PublicTournamentSnapshot | null,
): jsPDF {
  const meta = extractReportMetadata(snapshot);
  const rows = buildGroupFixturesRows(snapshot);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const startY = addDocumentMasthead(
    doc,
    meta,
    'Official Group Stage Fixtures Schedule',
    `24 Round-Robin Matches (Groups A–D, Rounds 1–3)  ·  Verified Results: ${meta.verifiedGroupResultsCount}/${meta.totalGroupMatches}`,
  );

  autoTable(doc, {
    startY,
    margin: { left: 14, right: 14, bottom: 18 },
    head: [
      [
        'Fixture ID',
        'Group',
        'Round',
        'Board',
        'Scheduled Time',
        'White Pieces',
        'Black Pieces',
        'Match Status',
        'Verified Result',
      ],
    ],
    body: rows.map((r) => [
      r.fixtureId,
      `Group ${r.groupCode}`,
      `R${r.round}`,
      `Board ${r.boardNumber}`,
      r.scheduledTimeLabel,
      `${r.whiteName}${r.whiteStudentId !== '—' ? ` (${r.whiteStudentId})` : ''}`,
      `${r.blackName}${r.blackStudentId !== '—' ? ` (${r.blackStudentId})` : ''}`,
      r.matchStatus,
      r.verifiedOutcome,
    ]),
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.3,
      textColor: TEXT_DARK,
      lineColor: BORDER_SUBTLE,
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: BRAND_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: SURFACE_ALT,
    },
    columnStyles: {
      0: { cellWidth: 30, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 18 },
      2: { halign: 'center', cellWidth: 14 },
      3: { halign: 'center', cellWidth: 18 },
      4: { cellWidth: 32 },
      7: { halign: 'center', cellWidth: 24 },
      8: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
    },
  });

  addPageFooters(doc, meta);
  return doc;
}

export function createMatchScoreSheetsPdf(
  snapshot: PublicTournamentSnapshot | null,
  filterGroup: GroupCode | 'ALL' = 'ALL',
): jsPDF {
  const meta = extractReportMetadata(snapshot);
  const sheets = buildMatchScoreSheets(snapshot, filterGroup);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const scopeLabel = filterGroup === 'ALL' ? 'All Groups (A–D)' : `Group ${filterGroup}`;

  sheets.forEach((sheet, index) => {
    const slotOnPage = index % 2; // 2 clean printable score sheets per A4 page
    if (index > 0 && slotOnPage === 0) {
      doc.addPage();
    }

    const offsetY = slotOnPage === 0 ? 10 : 148;
    const x = 14;
    const width = 182;

    // Score sheet container box
    doc.setDrawColor(...BRAND_NAVY);
    doc.setLineWidth(0.5);
    doc.rect(x, offsetY, width, 128);

    // Header band
    doc.setFillColor(...BRAND_NAVY);
    doc.rect(x, offsetY, width, 12, 'F');

    drawQuadAiLogoVector(doc, x + 3, offsetY + 2, 8, 'dark-bg');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text(
      `OFFICIAL MATCH SCORE SHEET  ·  ${sheet.fixtureId}`,
      x + width - 3,
      offsetY + 5.5,
      { align: 'right' },
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND_GOLD);
    doc.text(
      `${meta.tournamentTitle} (${scopeLabel})`,
      x + width - 3,
      offsetY + 9.8,
      { align: 'right' },
    );

    // Match metadata strip
    doc.setFillColor(...SURFACE_ALT);
    doc.rect(x, offsetY + 12, width, 16, 'F');
    doc.setDrawColor(...BORDER_SUBTLE);
    doc.line(x, offsetY + 28, x + width, offsetY + 28);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...BRAND_NAVY);
    doc.text(
      `Group ${sheet.groupCode}   |   Round ${sheet.round}   |   Board ${sheet.boardNumber}   |   Schedule: ${sheet.scheduledTimeLabel}`,
      x + 4,
      offsetY + 17.5,
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...TEXT_DARK);
    doc.text(
      `WHITE: ${sheet.whiteName} (${sheet.whiteStudentId})`,
      x + 4,
      offsetY + 24,
    );
    doc.text(
      `BLACK: ${sheet.blackName} (${sheet.blackStudentId})`,
      x + width / 2 + 2,
      offsetY + 24,
    );

    // Dual-column move notation grid (Moves 1..15 left, 16..30 right)
    const tableY = offsetY + 30;
    const moveRows: string[][] = [];
    for (let m = 1; m <= 15; m += 1) {
      moveRows.push([`${m}.`, '', '', `${m + 15}.`, '', '']);
    }

    autoTable(doc, {
      startY: tableY,
      margin: { left: x + 3, right: x + 3 },
      tableWidth: width - 6,
      head: [['#', 'White Move', 'Black Move', '#', 'White Move', 'Black Move']],
      body: moveRows,
      theme: 'grid',
      styles: {
        fontSize: 7,
        cellPadding: 1.15,
        textColor: TEXT_DARK,
        lineColor: BORDER_SUBTLE,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [235, 238, 244],
        textColor: BRAND_NAVY,
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { cellWidth: 39 },
        2: { cellWidth: 39 },
        3: { halign: 'center', cellWidth: 10 },
        4: { cellWidth: 39 },
        5: { cellWidth: 39 },
      },
    });

    // Result checkboxes & signature block at bottom of sheet
    const sigY = offsetY + 111;
    doc.setDrawColor(...BORDER_SUBTLE);
    doc.line(x, sigY - 3, x + width, sigY - 3);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...BRAND_NAVY);
    const outcomeMark = (code: '1-0' | '1/2-1/2' | '0-1') =>
      sheet.verifiedOutcome === code ? '[X]' : '[  ]';

    doc.text(
      `Result:   ${outcomeMark('1-0')} 1 - 0 (White)     ${outcomeMark('1/2-1/2')} 1/2 - 1/2 (Draw)     ${outcomeMark('0-1')} 0 - 1 (Black)`,
      x + 4,
      sigY + 2,
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text('White Signature: _______________________', x + 4, sigY + 11);
    doc.text('Black Signature: _______________________', x + 65, sigY + 11);
    doc.text('Arbiter Verification: ___________________', x + 126, sigY + 11);
  });

  addPageFooters(doc, meta);
  return doc;
}

export function createGroupLeaderboardsPdf(
  snapshot: PublicTournamentSnapshot | null,
): jsPDF {
  const meta = extractReportMetadata(snapshot);
  const groups = buildGroupLeaderboardList(snapshot);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let cursorY = addDocumentMasthead(
    doc,
    meta,
    'Group-Wise Official Standings (Groups A–D)',
    'Top two verified finishers per group qualify for the 8-player Knockout Stage · Win = 1, Draw = 0.5, Loss = 0',
  );

  groups.forEach((group, idx) => {
    if (idx === 2) {
      doc.addPage();
      cursorY = addDocumentMasthead(
        doc,
        meta,
        'Group-Wise Official Standings (Groups C–D)',
        'Tie-breaks: Head-to-Head · Buchholz · Sonneborn-Berger · Playoff if still tied for qualification',
      );
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...BRAND_NAVY);
    doc.text(
      `${group.groupName}  (${group.matchesPlayed}/${group.totalGroupMatches} verified matches)`,
      14,
      cursorY + 3,
    );

    autoTable(doc, {
      startY: cursorY + 6,
      margin: { left: 14, right: 14, bottom: 18 },
      head: [['Rank', 'Player', 'Student ID', 'P', 'W', 'D', 'L', 'Pts', 'Qualification']],
      body: group.rows.map((row) => [
        row.rank,
        row.displayName,
        row.studentId ?? '—',
        row.played,
        row.wins,
        row.draws,
        row.losses,
        row.points.toFixed(1),
        row.qualificationStatus === 'qualified'
          ? 'Qualified (Top 2)'
          : row.qualificationStatus === 'playoff_required'
            ? 'Playoff Required'
            : row.qualificationStatus === 'eliminated'
              ? 'Eliminated'
              : row.qualificationStatus === 'in_contention'
                ? 'In Contention'
                : 'Pending',
      ]),
      theme: 'grid',
      styles: {
        fontSize: 8.5,
        cellPadding: 2.5,
        textColor: TEXT_DARK,
        lineColor: BORDER_SUBTLE,
        lineWidth: 0.25,
      },
      headStyles: {
        fillColor: BRAND_NAVY,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 12, fontStyle: 'bold' },
        2: { cellWidth: 26 },
        3: { halign: 'center', cellWidth: 10 },
        4: { halign: 'center', cellWidth: 10 },
        5: { halign: 'center', cellWidth: 10 },
        6: { halign: 'center', cellWidth: 10 },
        7: { halign: 'right', cellWidth: 14, fontStyle: 'bold' },
        8: { halign: 'center', cellWidth: 32 },
      },
      didParseCell(data) {
        if (data.section === 'body' && data.row.index < 2) {
          data.cell.styles.fillColor = BRAND_GOLD_SOFT;
        }
      },
    });

    cursorY = getLastTableFinalY(doc, cursorY + 42) + 12;
  });

  addPageFooters(doc, meta);
  return doc;
}

export function createOverallLeaderboardPdf(
  snapshot: PublicTournamentSnapshot | null,
): jsPDF {
  const meta = extractReportMetadata(snapshot);
  const rows = buildOverallLeaderboardRows(snapshot);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const startY = addDocumentMasthead(
    doc,
    meta,
    'Overall Championship Leaderboard',
    `All 16 Tournament Slots Ranked by Points, Buchholz & Sonneborn-Berger  ·  Verified Matches: ${meta.verifiedGroupResultsCount}/${meta.totalGroupMatches}`,
  );

  autoTable(doc, {
    startY,
    margin: { left: 14, right: 14, bottom: 18 },
    head: [
      [
        'Rank',
        'Player',
        'Student ID',
        'Group',
        'Played',
        'Wins',
        'Draws',
        'Losses',
        'Points',
        'Buchholz',
        'Sonneborn-Berger',
        'Status',
      ],
    ],
    body: rows.map((row) => [
      row.rank,
      row.displayName,
      row.studentId ?? '—',
      `Group ${row.groupCode}`,
      row.played,
      row.wins,
      row.draws,
      row.losses,
      row.points.toFixed(1),
      row.buchholz.toFixed(1),
      row.sonnebornBerger.toFixed(2),
      row.qualificationStatus === 'qualified'
        ? 'Qualified'
        : row.qualificationStatus === 'playoff_required'
          ? 'Playoff Required'
          : row.qualificationStatus === 'eliminated'
            ? 'Eliminated'
            : row.qualificationStatus === 'in_contention'
              ? 'In Contention'
              : 'Pending',
    ]),
    theme: 'grid',
    styles: {
      fontSize: 8.2,
      cellPadding: 2.3,
      textColor: TEXT_DARK,
      lineColor: BORDER_SUBTLE,
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: BRAND_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: SURFACE_ALT,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14, fontStyle: 'bold' },
      3: { halign: 'center', cellWidth: 18 },
      4: { halign: 'center', cellWidth: 14 },
      5: { halign: 'center', cellWidth: 14 },
      6: { halign: 'center', cellWidth: 14 },
      7: { halign: 'center', cellWidth: 14 },
      8: { halign: 'right', cellWidth: 16, fontStyle: 'bold' },
      9: { halign: 'right', cellWidth: 20 },
      10: { halign: 'right', cellWidth: 28 },
      11: { halign: 'center', cellWidth: 28 },
    },
  });

  addPageFooters(doc, meta);
  return doc;
}

export function createKnockoutBracketPdf(
  snapshot: PublicTournamentSnapshot | null,
): jsPDF {
  const meta = extractReportMetadata(snapshot);
  const knockout = snapshot?.knockout;
  const ordered = buildKnockoutBracketExportRows(snapshot);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const startY = addDocumentMasthead(
    doc,
    meta,
    'Official Knockout Championship Bracket',
    knockout?.isQualificationReady
      ? 'Quarterfinals (A1vB2, B1vA2, C1vD2, D1vC2) -> Semifinals -> Third Place & Championship Final'
      : knockout?.qualificationBlockReason || 'Knockout seats unlock once all 24 group matches are verified.',
  );

  // Visual Bracket Diagram on Page 1
  const drawMatchBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    code: string,
    whiteName: string,
    blackName: string,
    resultLabel: string | null,
    highlight = false,
  ) => {
    const cardBg: [number, number, number] = highlight ? BRAND_GOLD_SOFT : [255, 255, 255];
    doc.setFillColor(...cardBg);
    doc.setDrawColor(...(highlight ? BRAND_GOLD : BRAND_NAVY));
    doc.setLineWidth(highlight ? 0.6 : 0.35);
    doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');

    doc.setFillColor(...BRAND_NAVY);
    doc.rect(x, y, w, 5.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...BRAND_GOLD);
    doc.text(code, x + 2.5, y + 3.9);

    if (resultLabel) {
      doc.setTextColor(255, 255, 255);
      doc.text(resultLabel, x + w - 2.5, y + 3.9, { align: 'right' });
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...TEXT_DARK);
    doc.text(`W: ${whiteName}`.slice(0, 30), x + 2.5, y + 10.5);
    doc.setDrawColor(...BORDER_SUBTLE);
    doc.line(x + 2, y + 12.2, x + w - 2, y + 12.2);
    doc.text(`B: ${blackName}`.slice(0, 30), x + 2.5, y + 16.5);
  };

  if (knockout) {
    const qfs = [
      knockout.matches.QF1,
      knockout.matches.QF3,
      knockout.matches.QF2,
      knockout.matches.QF4,
    ];
    const sfs = [knockout.matches.SF1, knockout.matches.SF2];
    const finalMatch = knockout.matches.FINAL;
    const thirdMatch = knockout.matches['3RD'];

    const qfX = 14;
    const sfX = 88;
    const finX = 162;
    const champX = 232;
    const boxW = 58;
    const boxH = 19.5;
    const qfYs = [startY + 4, startY + 28, startY + 56, startY + 80];
    const sfYs = [startY + 16, startY + 68];
    const finY = startY + 42;
    const thirdY = startY + 80;

    qfs.forEach((m, i) => {
      drawMatchBox(
        qfX,
        qfYs[i],
        boxW,
        boxH,
        m.id,
        m.whitePlayer?.displayName ?? m.whitePlaceholder,
        m.blackPlayer?.displayName ?? m.blackPlaceholder,
        m.resultDisplay,
      );
    });

    sfs.forEach((m, i) => {
      drawMatchBox(
        sfX,
        sfYs[i],
        boxW,
        boxH,
        m.id,
        m.whitePlayer?.displayName ?? m.whitePlaceholder,
        m.blackPlayer?.displayName ?? m.blackPlaceholder,
        m.resultDisplay,
      );
    });

    drawMatchBox(
      finX,
      finY,
      boxW,
      boxH,
      'FINAL',
      finalMatch.whitePlayer?.displayName ?? finalMatch.whitePlaceholder,
      finalMatch.blackPlayer?.displayName ?? finalMatch.blackPlaceholder,
      finalMatch.resultDisplay,
      true,
    );

    drawMatchBox(
      finX,
      thirdY,
      boxW,
      boxH,
      '3RD PLACE',
      thirdMatch.whitePlayer?.displayName ?? thirdMatch.whitePlaceholder,
      thirdMatch.blackPlayer?.displayName ?? thirdMatch.blackPlaceholder,
      thirdMatch.resultDisplay,
    );

    // Connector lines
    doc.setDrawColor(...BRAND_GOLD);
    doc.setLineWidth(0.5);
    // QF1 & QF3 -> SF1
    doc.line(qfX + boxW, qfYs[0] + boxH / 2, qfX + boxW + 8, qfYs[0] + boxH / 2);
    doc.line(qfX + boxW, qfYs[1] + boxH / 2, qfX + boxW + 8, qfYs[1] + boxH / 2);
    doc.line(qfX + boxW + 8, qfYs[0] + boxH / 2, qfX + boxW + 8, qfYs[1] + boxH / 2);
    doc.line(qfX + boxW + 8, sfYs[0] + boxH / 2, sfX, sfYs[0] + boxH / 2);

    // QF2 & QF4 -> SF2
    doc.line(qfX + boxW, qfYs[2] + boxH / 2, qfX + boxW + 8, qfYs[2] + boxH / 2);
    doc.line(qfX + boxW, qfYs[3] + boxH / 2, qfX + boxW + 8, qfYs[3] + boxH / 2);
    doc.line(qfX + boxW + 8, qfYs[2] + boxH / 2, qfX + boxW + 8, qfYs[3] + boxH / 2);
    doc.line(qfX + boxW + 8, sfYs[1] + boxH / 2, sfX, sfYs[1] + boxH / 2);

    // SF1 & SF2 -> FINAL
    doc.line(sfX + boxW, sfYs[0] + boxH / 2, sfX + boxW + 8, sfYs[0] + boxH / 2);
    doc.line(sfX + boxW, sfYs[1] + boxH / 2, sfX + boxW + 8, sfYs[1] + boxH / 2);
    doc.line(sfX + boxW + 8, sfYs[0] + boxH / 2, sfX + boxW + 8, sfYs[1] + boxH / 2);
    doc.line(sfX + boxW + 8, finY + boxH / 2, finX, finY + boxH / 2);

    // FINAL -> CHAMPION CARD
    doc.line(finX + boxW, finY + boxH / 2, champX, finY + boxH / 2);
    doc.setFillColor(...BRAND_NAVY);
    doc.setDrawColor(...BRAND_GOLD);
    doc.setLineWidth(0.8);
    doc.roundedRect(champX, finY - 6, 51, 32, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND_GOLD);
    doc.text('2026 CHAMPION', champX + 25.5, finY + 2, { align: 'center' });

    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(
      knockout.champion?.displayName ?? 'Pending Final',
      champX + 25.5,
      finY + 12,
      { align: 'center', maxWidth: 46 },
    );
    if (knockout.champion?.studentId) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(210, 220, 234);
      doc.text(
        `${knockout.champion.studentId} · Group ${knockout.champion.groupCode}`,
        champX + 25.5,
        finY + 20,
        { align: 'center' },
      );
    }
  }

  // Page 2: Structured Knockout Ledger Table
  doc.addPage();
  const tableStartY = addDocumentMasthead(
    doc,
    meta,
    'Knockout Stage Match Ledger',
    'Verified pairings, playoff resolution notes, and advancing winners',
  );

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: 14, right: 14, bottom: 18 },
    head: [['Match', 'Stage', 'White', 'Black', 'Status', 'Result', 'Winner']],
    body: ordered.map((m) => [
      m.id,
      m.title,
      m.whitePlayer?.displayName ?? m.whitePlaceholder,
      m.blackPlayer?.displayName ?? m.blackPlaceholder,
      m.status.replace('_', ' '),
      m.resultDisplay ?? 'Pending',
      m.winner?.displayName ?? 'TBD',
    ]),
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.6,
      textColor: TEXT_DARK,
      lineColor: BORDER_SUBTLE,
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: BRAND_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: SURFACE_ALT,
    },
  });

  addPageFooters(doc, meta);
  return doc;
}

export function createTournamentResultsPdf(
  snapshot: PublicTournamentSnapshot | null,
): jsPDF {
  const meta = extractReportMetadata(snapshot);
  const results = buildVerifiedTournamentResults(snapshot);
  const knockout = snapshot?.knockout;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let cursorY = addDocumentMasthead(
    doc,
    meta,
    'Official Verified Tournament Results',
    'Contains strictly arbiter-verified match outcomes across Group Stage and Knockout Stage',
  );

  // Podium Summary Card
  doc.setFillColor(...BRAND_GOLD_SOFT);
  doc.setDrawColor(...BRAND_GOLD);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, cursorY, 182, 22, 1.8, 1.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND_NAVY);
  doc.text('CHAMPIONSHIP PODIUM', 18, cursorY + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...TEXT_DARK);
  doc.text(
    `1st Champion: ${knockout?.champion?.displayName ?? 'Pending Final'}`,
    18,
    cursorY + 13.5,
  );
  doc.text(
    `2nd Runner-Up: ${knockout?.runnerUp?.displayName ?? 'Pending Final'}`,
    80,
    cursorY + 13.5,
  );
  doc.text(
    `3rd Place: ${knockout?.thirdPlace?.displayName ?? 'Pending 3rd Place'}`,
    140,
    cursorY + 13.5,
  );

  cursorY += 29;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14, bottom: 18 },
    head: [['Stage', 'Match', 'Round / Group', 'White vs Black', 'Result', 'Winner', 'Notes']],
    body:
      results.length > 0
        ? results.map((r) => [
            r.stage,
            r.matchCode,
            r.groupOrRound,
            `${r.whiteName} vs ${r.blackName}`,
            r.outcome,
            r.winnerName,
            r.note,
          ])
        : [['—', '—', 'No verified results published yet', '—', '—', '—', '—']],
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.3,
      textColor: TEXT_DARK,
      lineColor: BORDER_SUBTLE,
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: BRAND_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: SURFACE_ALT,
    },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 26, fontStyle: 'bold' },
      4: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
    },
  });

  addPageFooters(doc, meta);
  return doc;
}

export function createChampionCertificatePdf(
  snapshot: PublicTournamentSnapshot | null,
): jsPDF {
  const cert = buildChampionCertificateData(snapshot);
  if (!cert.isEligible || !cert.championName || !cert.certificateNumber) {
    throw new Error(
      cert.ineligibilityReason ||
        'Champion certificate requires a verified tournament champion.',
    );
  }

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth(); // 297
  const h = doc.internal.pageSize.getHeight(); // 210

  // Archival Ivory Background
  doc.setFillColor(...BRAND_IVORY);
  doc.rect(0, 0, w, h, 'F');

  // Deep Navy Outer Border
  doc.setDrawColor(...BRAND_NAVY);
  doc.setLineWidth(3.2);
  doc.rect(8, 8, w - 16, h - 16);

  // Double Gold Filigree Frame
  doc.setDrawColor(...BRAND_GOLD);
  doc.setLineWidth(0.9);
  doc.rect(12, 12, w - 24, h - 24);
  doc.setLineWidth(0.35);
  doc.rect(14.5, 14.5, w - 29, h - 29);

  // Architectural Corner Brackets
  const cornerLen = 11;
  doc.setDrawColor(...BRAND_NAVY);
  doc.setLineWidth(1.2);
  // Top-left
  doc.line(12, 12 + cornerLen, 12, 12);
  doc.line(12, 12, 12 + cornerLen, 12);
  // Top-right
  doc.line(w - 12 - cornerLen, 12, w - 12, 12);
  doc.line(w - 12, 12, w - 12, 12 + cornerLen);
  // Bottom-left
  doc.line(12, h - 12 - cornerLen, 12, h - 12);
  doc.line(12, h - 12, 12 + cornerLen, h - 12);
  // Bottom-right
  doc.line(w - 12 - cornerLen, h - 12, w - 12, h - 12);
  doc.line(w - 12, h - 12 - cornerLen, w - 12, h - 12);

  // Top Header Navy Banner Pill
  doc.setFillColor(...BRAND_NAVY);
  doc.roundedRect(w / 2 - 48, 22, 96, 18, 2, 2, 'F');
  drawQuadAiLogoVector(doc, w / 2 - 42, 24.5, 13, 'dark-bg');

  // Certificate Title
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(...BRAND_NAVY);
  doc.text('CERTIFICATE OF CHAMPIONSHIP', w / 2, 56, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...BRAND_GOLD);
  doc.text(cert.tournamentName.toUpperCase(), w / 2, 65, { align: 'center' });

  // Gold horizontal divider
  doc.setDrawColor(...BRAND_GOLD);
  doc.setLineWidth(0.6);
  doc.line(w / 2 - 55, 70, w / 2 + 55, 70);

  // Citation Lead-in
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('THIS OFFICIAL HONOR IS PROUDLY PRESENTED TO', w / 2, 83, {
    align: 'center',
  });

  // Champion's Name
  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  doc.setTextColor(...BRAND_NAVY);
  doc.text(cert.championName, w / 2, 102, { align: 'center' });

  // Underline under Champion's Name
  doc.setDrawColor(...BRAND_GOLD);
  doc.setLineWidth(0.75);
  doc.line(w / 2 - 78, 107, w / 2 + 78, 107);

  if (cert.championStudentId) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      `Student ID: ${cert.championStudentId}${cert.championGroupCode ? `  ·  Qualifier from Group ${cert.championGroupCode}` : ''}`,
      w / 2,
      115,
      { align: 'center' },
    );
  }

  // Formal Recognition Statement
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(...TEXT_DARK);
  const statement = `In recognition of strategic excellence, sportsmanship, and victory in the ${cert.tournamentName}${cert.venue && cert.venue !== 'To be announced' ? ` held at ${cert.venue}` : ''}.`;
  doc.text(statement, w / 2, 129, {
    align: 'center',
    maxWidth: 215,
  });

  // Official Gold Seal Emblem (Center Bottom)
  const sealX = w / 2;
  const sealY = 166;
  doc.setFillColor(...BRAND_NAVY);
  doc.setDrawColor(...BRAND_GOLD);
  doc.setLineWidth(1.1);
  doc.circle(sealX, sealY, 15.5, 'FD');
  doc.setLineWidth(0.4);
  doc.circle(sealX, sealY, 12.5, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...BRAND_GOLD);
  doc.text('QUAD AI', sealX, sealY - 2, { align: 'center' });
  doc.setFontSize(6);
  doc.setTextColor(255, 255, 255);
  doc.text('CHAMPION', sealX, sealY + 3, { align: 'center' });
  doc.text(cert.season, sealX, sealY + 7.5, { align: 'center' });

  // Left: Awarded Date & Arbiter line
  doc.setDrawColor(...BRAND_NAVY);
  doc.setLineWidth(0.4);
  doc.line(32, 166, 102, 166);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...BRAND_NAVY);
  doc.text(cert.awardedDateLabel, 67, 162, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('Date of Championship Award', 67, 172, { align: 'center' });

  // Right: Certificate Number & Verification
  doc.line(w - 102, 166, w - 32, 166);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_NAVY);
  doc.text(cert.certificateNumber, w - 67, 162, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('Official Certificate Number', w - 67, 172, { align: 'center' });

  // Tagline footer
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND_GOLD);
  doc.text(cert.tagline, w / 2, h - 18, { align: 'center' });

  return doc;
}

export function downloadPlayerRegistrationPdf(
  snapshot: PublicTournamentSnapshot | null,
): void {
  createPlayerRegistrationPdf(snapshot).save('quad-ai-player-registration-2026.pdf');
}

export function downloadGroupFixturesPdf(
  snapshot: PublicTournamentSnapshot | null,
): void {
  createGroupFixturesPdf(snapshot).save('quad-ai-group-fixtures-2026.pdf');
}

export function downloadMatchScoreSheetsPdf(
  snapshot: PublicTournamentSnapshot | null,
  filterGroup: GroupCode | 'ALL' = 'ALL',
): void {
  const suffix = filterGroup === 'ALL' ? 'all-groups' : `group-${filterGroup.toLowerCase()}`;
  createMatchScoreSheetsPdf(snapshot, filterGroup).save(
    `quad-ai-match-score-sheets-${suffix}-2026.pdf`,
  );
}

export function downloadGroupLeaderboardsPdf(
  snapshot: PublicTournamentSnapshot | null,
): void {
  createGroupLeaderboardsPdf(snapshot).save('quad-ai-group-leaderboards-2026.pdf');
}

export function downloadOverallLeaderboardPdf(
  snapshot: PublicTournamentSnapshot | null,
): void {
  createOverallLeaderboardPdf(snapshot).save('quad-ai-overall-leaderboard-2026.pdf');
}

export function downloadKnockoutBracketPdf(
  snapshot: PublicTournamentSnapshot | null,
): void {
  createKnockoutBracketPdf(snapshot).save('quad-ai-knockout-bracket-2026.pdf');
}

export function downloadTournamentResultsPdf(
  snapshot: PublicTournamentSnapshot | null,
): void {
  createTournamentResultsPdf(snapshot).save('quad-ai-tournament-results-2026.pdf');
}

export function downloadChampionCertificatePdf(
  snapshot: PublicTournamentSnapshot | null,
): void {
  const cert = buildChampionCertificateData(snapshot);
  const serial = cert.certificateNumber?.toLowerCase() || 'champion';
  createChampionCertificatePdf(snapshot).save(
    `quad-ai-champion-certificate-${serial}.pdf`,
  );
}
