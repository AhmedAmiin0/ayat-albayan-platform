import { driveFolderLink, folderIdIn, sheetLink, type Program } from '@ab/catalog';
import { normalizeArabic } from '@ab/core';
import { ar } from '@/common/infra/i18n/server-text';
import type { CellValue, Rows } from '@/modules/platform/google-sync/google-client.port';
import { textCell } from './attendance-row';

// docs/24 §2.6: upserts only its student's row, matched by folder link then name.

export interface SummaryStudent {
  name: string;
  teacherName: string;
  program: Program | null;
  folderId: string;
  attendanceSheetId: string;
}

interface SummaryStats {
  first: string | null;
  last: string | null;
  count: number;
}

/** rows = A2:H (sheet row = index + 2). The sheet row of this student, or null. */
export function findSummaryRow(
  rows: Rows,
  s: Pick<SummaryStudent, 'name' | 'folderId'>,
): number | null {
  const byFolder = rows.findIndex((r) => folderIdIn(r[6]) === s.folderId);
  if (byFolder >= 0) return byFolder + 2;
  const name = normalizeArabic(s.name);
  const byName = name
    ? rows.findIndex((r) => typeof r[0] === 'string' && normalizeArabic(r[0]) === name)
    : -1;
  return byName >= 0 ? byName + 2 : null;
}

/**
 * A new student's whole row, A..H. Name and teacher go in as text: USER_ENTERED would read a name
 * typed as «+966…» (or «=…») as a formula, which is how AB-0033 became «#ERROR!».
 */
export function newSummaryRow(s: SummaryStudent, stats: SummaryStats): CellValue[] {
  return [
    textCell(s.name),
    textCell(s.teacherName),
    s.program ? ar.enums.program[s.program] : '',
    stats.first ?? '',
    stats.last ?? '',
    stats.count,
    driveFolderLink(s.folderId),
    sheetLink(s.attendanceSheetId),
  ];
}

/**
 * The cells the platform rewrites on an existing row: D..F always (recomputed), G and H only
 * where they are blank. A..C (name, teacher, program) stay as the script wrote them.
 */
export function summaryUpdates(
  existing: readonly CellValue[],
  s: SummaryStudent,
  stats: SummaryStats,
): { range: string; values: CellValue[] }[] {
  const out = [
    { range: 'D', values: [stats.first ?? '', stats.last ?? '', stats.count] as CellValue[] },
  ];
  const blank = (c: CellValue | undefined) => c === undefined || c === null || c === '';
  if (blank(existing[6])) out.push({ range: 'G', values: [driveFolderLink(s.folderId)] });
  if (blank(existing[7])) out.push({ range: 'H', values: [sheetLink(s.attendanceSheetId)] });
  return out;
}

const SHEET_ID = /\/spreadsheets\/d\/([A-Za-z0-9_-]{10,})/;
const trimmedText = (c: CellValue | undefined): string => (typeof c === 'string' ? c.trim() : '');
const sheetIdIn = (c: CellValue | undefined): string | null =>
  typeof c === 'string' ? (SHEET_ID.exec(c)?.[1] ?? null) : null;

/** The summary sheet's rows that point at a folder, for discovery's student suggestions. */
export function summaryLinks(
  rows: Rows,
): { name: string; folderId: string; sheetId: string | null }[] {
  return rows.flatMap((r) => {
    const folderId = folderIdIn(r[6]);
    const name = trimmedText(r[0]);
    if (!folderId || !name) return [];
    return [{ name, folderId, sheetId: sheetIdIn(r[7]) }];
  });
}
