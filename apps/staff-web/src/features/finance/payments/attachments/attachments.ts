import { PAYMENT_ATTACHMENTS_MAX, type PaymentAttachmentView } from '@ab/money';
import { useRef } from 'react';
import { t } from '@ab/web-kit';
import { receiptProblem } from './ReceiptField';

// Optional, capped, each checked like a receipt before upload; the API checks them again.

export type AttachmentProblem = 'receipt_type' | 'receipt_too_large' | 'too_many_attachments';

/** The picked files added to the list (as `wrap` turns them into items); bad files are left out, the first problem returned. */
export function addAttachments<T>(
  list: readonly T[],
  picked: readonly File[],
  opts: { maxBytes: number; wrap: (file: File) => T },
): { list: T[]; problem: AttachmentProblem | null } {
  const next = [...list];
  let problem: AttachmentProblem | null = null;
  for (const file of picked) {
    const bad = receiptProblem(file, opts.maxBytes);
    if (bad) problem ??= bad;
    else if (next.length >= PAYMENT_ATTACHMENTS_MAX) problem ??= 'too_many_attachments';
    else next.push(opts.wrap(file));
  }
  return { list: next, problem };
}

/** The legacy receipt comes first. */
export function attachmentLabels(rows: readonly PaymentAttachmentView[]): string[] {
  let n = 0;
  return rows.map((r) => (r.legacy ? t.payments.legacyReceipt : t.payments.attachmentN.replace('{n}', String((n += 1)))));
}

export type Uploader = (input: { subscriptionId: string; file: File }) => Promise<string>;

/**
 * Uploads each file once per package: the retry after a lost reply re-sends the same paths instead of
 * uploading the files again (the clientRequestId then returns the payment already recorded).
 * Another `requestId` uploads anew: a stored file belongs to one payment (409 attachment_in_use).
 */
export function useUploadOnce(
  upload: Uploader,
): (subscriptionId: string, file: File, requestId?: string) => Promise<string> {
  const done = useRef(new Map<File, { scope: string; path: string }>());
  return async (subscriptionId, file, requestId = '') => {
    const scope = `${requestId}/${subscriptionId}`;
    const hit = done.current.get(file);
    if (hit?.scope === scope) return hit.path;
    const path = await upload({ subscriptionId, file });
    done.current.set(file, { scope, path });
    return path;
  };
}
