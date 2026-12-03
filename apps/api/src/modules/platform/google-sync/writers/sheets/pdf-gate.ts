import { GOOGLE_SKIP_REASONS, type GoogleSkipReason } from '@ab/shared';
import type { SiblingItem, SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import { later } from '@/modules/platform/google-sync/sync/write-context';
import type { PdfGate } from './sheet-rows.types';

const isSkipReason = (r: string | null): r is GoogleSkipReason =>
  GOOGLE_SKIP_REASONS.some((x) => x === r);

const skipReasonOf = (r: string | null): GoogleSkipReason | null => (isSkipReason(r) ? r : null);

/** The attendance row waits for its report's PDF: queued, skipped with it, or failed. */
export function pdfGate(item: SyncItem, pdf: SiblingItem | null): PdfGate {
  if (!pdf || pdf.state === 'pending')
    return { kind: 'wait', result: later(item, 'pdf_not_synced') };
  const skip = pdf.state === 'skipped' ? skipReasonOf(pdf.skip_reason) : null;
  if (skip) return { kind: 'wait', result: { state: 'skipped', reason: skip } };
  return syncedPdf(item, pdf);
}

// failed / gone: wait for the PDF; its sync re-queues this row (GoogleSyncProcessor).
function syncedPdf(item: SyncItem, pdf: SiblingItem): PdfGate {
  if (pdf.state !== 'synced' || !pdf.google_id) {
    const attempts = item.attempts;
    return { kind: 'wait', result: { state: 'failed', error: 'pdf_not_synced', attempts } };
  }
  return { kind: 'ready', fileId: pdf.google_id };
}
