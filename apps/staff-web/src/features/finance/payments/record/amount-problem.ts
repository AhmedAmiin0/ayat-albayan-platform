import { t } from '@ab/web-kit';

const AMOUNT_ERROR = { blank: t.common.required, invalid: t.payments.mobile.amountInvalid };

/** No error for a valid amount; else «required» when blank and «invalid» otherwise. */
export const amountProblem = (ok: boolean, raw: string): string | null =>
  ok ? null : AMOUNT_ERROR[raw.trim() ? 'invalid' : 'blank'];
