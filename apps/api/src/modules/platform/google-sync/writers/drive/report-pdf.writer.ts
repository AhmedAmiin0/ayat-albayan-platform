import { Injectable } from '@nestjs/common';
import { BUCKETS } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { matchDate } from '@/modules/platform/google-sync/writers/sheets/attendance-row';
import { contentHash } from '@/modules/platform/google-sync/writers/calendar/content-hash';
import { DriveFiles } from './drive-files';
import { TZ } from '@/modules/platform/google-sync/google-format';
import type { GoogleClient } from '@/modules/platform/google-sync/google-client.port';
import type { ItemResult, SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import { GoogleSyncSource } from '@/modules/platform/google-sync/sync/google-sync.source.repo';
import { pdfName } from './pdf-name';
import { localDate } from '@/modules/platform/google-sync/writers/sheets/sheet-dates';
import {
  later,
  planned,
  synced,
  type ItemWriter,
  type WriteCtx,
} from '@/modules/platform/google-sync/sync/write-context';
import type { DriveNeed } from './drive.types';
import type { PdfUpload, ReadyPdf } from './report-pdf.types';

/** docs/24 §3, §2.5: replaces only a file we uploaded (appProperties); a deleted one is `gone`. */
@Injectable()
export class ReportPdfWriter implements ItemWriter {
  constructor(
    private readonly source: GoogleSyncSource,
    private readonly drive: DriveFiles,
    private readonly storage: StorageService,
  ) {}

  async write(item: SyncItem, ctx: WriteCtx): Promise<ItemResult> {
    const src = await this.source.report(item.subject_id);
    if (!src?.exportable) return { state: 'skipped', reason: 'not_platform_origin' };
    if (!src.pdfReady || !src.pdfPath) return later(item, 'pdf_not_ready');
    const date = localDate(src.startsAt, TZ);
    return this.place({ item, src, pdfPath: src.pdfPath, date }, ctx);
  }

  private async place(r: ReadyPdf, ctx: WriteCtx): Promise<ItemResult> {
    const need = await this.drive.need(r.src.studentId);
    if (need.kind === 'unmapped') return { state: 'skipped', reason: 'student_unmapped' };
    if (need.kind === 'no_root') return { state: 'skipped', reason: 'drive_unconfirmed' };
    return ctx.live ? this.upload(r, ctx.google) : plan(r, need);
  }

  private async upload(r: ReadyPdf, google: GoogleClient): Promise<ItemResult> {
    const { studentId, studentName } = r.src;
    const place = await this.drive.ensure({ google, studentId, studentName });
    if (!place) return { state: 'skipped', reason: 'drive_unconfirmed' };
    const spreadsheetId = place.sheetId;
    const rows = await google.readValues({
      spreadsheetId,
      range: 'A2:M',
      render: 'UNFORMATTED_VALUE',
    });
    const match = matchDate(rows, { date: r.date, pdfFileId: r.item.google_id });
    const alreadyInSheet = match.kind === 'script';
    const name = pdfName({ student: studentName, date: r.date, alreadyInSheet });
    const hash = contentHash({ version: r.src.version, name, folder: place.folderId });
    const up = { ...r, google, folderId: place.folderId, name, hash };
    return (await existing(up)) ?? this.send(up);
  }

  private async send(up: PdfUpload): Promise<ItemResult> {
    const bytes = await this.storage.download({ bucket: BUCKETS.reports, path: up.pdfPath });
    // Counted (backoff, 5 attempts), not `later`: a PDF lost in storage must not poll Google every
    // 15 s forever.
    if (!bytes) throw new Error('pdf_missing_in_storage');
    const parentId = up.folderId;
    if (up.item.google_id) {
      await up.google.updatePdf({ fileId: up.item.google_id, name: up.name, bytes });
      return synced({ googleId: up.item.google_id, parentId, hash: up.hash });
    }
    const appProperties = { ab_source: 'platform', ab_report_id: up.src.reportId };
    const made = await up.google.uploadPdf({ name: up.name, parentId, bytes, appProperties });
    return synced({ googleId: made.id, parentId, hash: up.hash });
  }
}

function plan(r: ReadyPdf, need: DriveNeed): ItemResult {
  const target = need.kind === 'ready' ? `drive:${need.drive.folderId}` : 'drive:new-folder';
  const summary = pdfName({ student: r.src.studentName, date: r.date, alreadyInSheet: false });
  return planned({ method: r.item.google_id ? 'PATCH' : 'POST', target, summary });
}

/** The verdict on the file already uploaded, or `null` when it must be uploaded or replaced. */
async function existing(up: PdfUpload): Promise<ItemResult | null> {
  if (!up.item.google_id) return null;
  const f = await up.google.getFile(up.item.google_id);
  if (!f || f.trashed) return { state: 'gone', error: 'deleted_in_google' };
  if (f.appProperties.ab_report_id !== up.src.reportId)
    return { state: 'failed', error: 'not_platform_file', attempts: up.item.attempts };
  return up.hash === up.item.content_hash
    ? synced({ googleId: f.id, parentId: up.folderId, hash: up.hash })
    : null;
}
