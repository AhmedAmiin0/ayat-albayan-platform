import { contentHash } from '@/modules/platform/google-sync/writers/calendar/content-hash';
import { TZ } from '@/modules/platform/google-sync/google-format';
import type { CellValue } from '@/modules/platform/google-sync/google-client.port';
import type { ItemResult, SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import {
  later,
  planned,
  synced,
  type WriteCtx,
} from '@/modules/platform/google-sync/sync/write-context';
import { attendanceRow, matchDate } from './attendance-row';
import { pdfGate } from './pdf-gate';
import { localDate } from './sheet-dates';
import type { AttendanceWrite, OwnRow, SheetDeps } from './sheet-rows.types';

/**
 * The attendance row is appended once, after the PDF, unless the old script already has that
 * student and date (`already_in_sheet`); our own row is found again by its PDF link, never by a
 * stored row number (docs/24 §2.5).
 */
export async function writeAttendance(
  deps: SheetDeps,
  item: SyncItem,
  ctx: WriteCtx,
): Promise<ItemResult> {
  const src = await deps.source.report(item.subject_id);
  if (!src?.exportable) return { state: 'skipped', reason: 'not_platform_origin' };
  const date = localDate(src.startsAt, TZ);
  const pdf = await deps.data.items.sibling({ kind: 'report_pdf', subjectId: item.subject_id });
  if (!ctx.live) return planned({ method: 'POST', target: 'sheet:attendance', summary: date });
  const gate = pdfGate(item, pdf);
  if (gate.kind === 'wait') return gate.result;
  return placeRow(deps, { item, src, date, pdfFileId: gate.fileId, google: ctx.google });
}

async function placeRow(deps: SheetDeps, a: AttendanceWrite): Promise<ItemResult> {
  const need = await deps.drive.need(a.src.studentId);
  if (need.kind !== 'ready') return later(a.item, 'sheet_not_ready');
  const spreadsheetId = need.drive.sheetId;
  const values = rowValues(a);
  const hash = contentHash(values);
  const rows = await a.google.readValues({
    spreadsheetId,
    range: 'A2:M',
    render: 'UNFORMATTED_VALUE',
  });
  const found = matchDate(rows, { date: a.date, pdfFileId: a.pdfFileId });
  if (found.kind === 'script') return { state: 'skipped', reason: 'already_in_sheet' };
  if (found.kind === 'ours') return rewriteRow(a, { spreadsheetId, row: found.row, values, hash });
  if (a.item.google_id) return { state: 'gone', error: 'row_deleted_in_google' };
  const { updatedRange } = await a.google.appendRow({ spreadsheetId, range: 'A1', values });
  return synced({ googleId: updatedRange || null, parentId: spreadsheetId, hash });
}

async function rewriteRow(a: AttendanceWrite, r: OwnRow): Promise<ItemResult> {
  const range = `A${r.row}:M${r.row}`;
  if (r.hash !== a.item.content_hash)
    await a.google.updateValues({ spreadsheetId: r.spreadsheetId, range, values: [r.values] });
  return synced({ googleId: range, parentId: r.spreadsheetId, hash: r.hash });
}

function rowValues(a: AttendanceWrite): CellValue[] {
  const { src } = a;
  return attendanceRow({
    date: a.date,
    seq: src.seq,
    teacherName: src.teacherName,
    program: src.report.program ?? src.studentProgram,
    attendance: src.report.attendance,
    recited: src.report.recited,
    newMemorization: src.report.new_memorization,
    revision: src.report.revision,
    gradeOverall: src.report.grade_overall,
    notes: src.report.notes,
    homework: src.report.homework,
    meetingLink: src.meetingLink,
    pdfFileId: a.pdfFileId,
  });
}
