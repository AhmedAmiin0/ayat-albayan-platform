import { contentHash } from '@/modules/platform/google-sync/writers/calendar/content-hash';
import type { ItemResult, SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import {
  later,
  planned,
  synced,
  type WriteCtx,
} from '@/modules/platform/google-sync/sync/write-context';
import { colLetter, rowOf } from './a1-range';
import { attendanceStats } from './attendance-row';
import { findSummaryRow, newSummaryRow, summaryUpdates } from './summary-row';
import { isOtherFolder } from './summary-folder';
import type { SheetDeps, SummaryTarget, SummaryUpsert, SummaryWrite } from './sheet-rows.types';

/**
 * The summary row is upserted: matched by folder link then name, D..F recomputed from the
 * attendance sheet (docs/24 §2.6).
 */
export async function writeSummary(
  deps: SheetDeps,
  item: SyncItem,
  ctx: WriteCtx,
): Promise<ItemResult> {
  const src = item.report_id ? await deps.source.report(item.report_id) : null;
  if (!src?.exportable) return { state: 'skipped', reason: 'not_platform_origin' };
  const acct = await deps.data.account.get();
  const summaryId = acct.drive_confirmed_at ? acct.summary_sheet_id : null;
  if (!summaryId) return { state: 'skipped', reason: 'drive_unconfirmed' };
  return summaryFor(deps, { item, src, summaryId }, ctx);
}

async function summaryFor(deps: SheetDeps, s: SummaryTarget, ctx: WriteCtx): Promise<ItemResult> {
  const need = await deps.drive.need(s.src.studentId);
  if (need.kind === 'unmapped') return { state: 'skipped', reason: 'student_unmapped' };
  if (!ctx.live)
    return planned({ method: 'PUT', target: `sheet:${s.summaryId}`, summary: s.src.studentName });
  if (need.kind !== 'ready') return waitForSheet(deps, s);
  return upsert({ ...s, google: ctx.google, drive: need.drive });
}

/**
 * The PDF makes the sheet: wait while it is queued; else fail (its sync re-queues this row),
 * never poll forever.
 */
async function waitForSheet(deps: SheetDeps, s: SummaryTarget): Promise<ItemResult> {
  const pdf = await deps.data.items.sibling({ kind: 'report_pdf', subjectId: s.src.reportId });
  if (pdf?.state === 'pending') return later(s.item, 'sheet_not_ready');
  return { state: 'failed', error: 'sheet_not_ready', attempts: s.item.attempts };
}

async function upsert(u: SummaryUpsert): Promise<ItemResult> {
  const { google, src, drive } = u;
  const att = await google.readValues({
    spreadsheetId: drive.sheetId,
    range: 'A2:M',
    render: 'UNFORMATTED_VALUE',
  });
  const stats = attendanceStats(att);
  const student = {
    name: src.studentName,
    teacherName: src.teacherName,
    program: src.studentProgram,
    folderId: drive.folderId,
    attendanceSheetId: drive.sheetId,
  };
  const rows = await google.readValues({
    spreadsheetId: u.summaryId,
    range: 'A2:H',
    render: 'FORMULA',
  });
  const row = findSummaryRow(rows, student);
  if (row !== null && isOtherFolder(rows[row - 2]?.[6], student.folderId))
    return { state: 'failed', error: 'summary_row_other_folder', attempts: u.item.attempts };
  const w = { ...u, rows, student, stats, hash: contentHash({ row, stats, student }) };
  return row === null ? append(w) : update(w, row);
}

async function append(w: SummaryWrite): Promise<ItemResult> {
  const values = newSummaryRow(w.student, w.stats);
  const { updatedRange } = await w.google.appendRow({
    spreadsheetId: w.summaryId,
    range: 'A1',
    values,
  });
  const googleId = updatedRange ? `A${rowOf(updatedRange) ?? ''}` : null;
  return synced({ googleId, parentId: w.summaryId, hash: w.hash });
}

async function update(w: SummaryWrite, row: number): Promise<ItemResult> {
  const done = synced({ googleId: `A${row}`, parentId: w.summaryId, hash: w.hash });
  if (w.hash === w.item.content_hash) return done;
  for (const u of summaryUpdates(w.rows[row - 2] ?? [], w.student, w.stats)) {
    const end = colLetter(u.range.charCodeAt(0) - 65 + u.values.length - 1);
    const range = `${u.range}${row}:${end}${row}`;
    await w.google.updateValues({ spreadsheetId: w.summaryId, range, values: [u.values] });
  }
  return done;
}
