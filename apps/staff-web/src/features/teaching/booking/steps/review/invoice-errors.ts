import { apiErrorCode } from '@ab/client-core';

// A missing, wrong or expired invoice, or one family's invoice missing, foreign or sent twice:
// fixed on the invoice step, not on the review (R-PAY-03).
const INVOICE_ERRORS: ReadonlySet<string> = new Set([
  'invoice_required',
  'invoice_type',
  'invoice_too_large',
  'invoice_path',
  'invoice_message',
  'media_expired',
  'invoice_family',
  'invoice_family_missing',
  'invoice_family_twice',
]);

export const isInvoiceError = (error: unknown): boolean =>
  INVOICE_ERRORS.has(apiErrorCode(error) ?? '');
