import { LEAD_STATUSES, STUDENT_STATUSES } from '@ab/catalog';
import { apiErrorCode } from '@ab/client-core';
import { formatPhone } from '@ab/core';
import type { CrmBulkResult, CrmContactRow, CrmContactStage, CrmSkipReason } from '@ab/shared';
import { ltr, t } from '@ab/mobile-kit';
import { z } from 'zod';

const C = t.crm.contacts.common;
const P = t.crm.contacts.phone;

/** The stage words: a lead's status, or a family's student status (read only, phase 5). */
const STAGE_WORDS = new Map<string, string>([
  ...LEAD_STATUSES.map((s) => [`lead:${s}`, t.enums.leadStatus[s]] as const),
  ...STUDENT_STATUSES.map((s) => [`student:${s}`, t.enums.studentStatus[s]] as const),
]);

export const stageWord = (stage: CrmContactStage): string => STAGE_WORDS.get(stage) ?? '';

/** The board's masked number: country code, first group and last, «+966 55 ••• 4412». */
export function maskedPhone(e164: string): string {
  const parts = formatPhone(e164).split(' ');
  if (parts.length < 4) return ltr(formatPhone(e164));
  return ltr([...parts.slice(0, 2), '•••', ...parts.slice(-1)].join(' '));
}

/** Under the name: the masked number, else the first handle, else the no-number word. */
export function reachText(row: Pick<CrmContactRow, 'phones' | 'handles'>): string {
  const phone = row.phones[0];
  const handle = row.handles[0];
  if (phone !== undefined) return maskedPhone(phone);
  return handle === undefined ? C.noNumberYet : ltr(`@${handle.handle}`);
}

export const nameOf = (row: Pick<CrmContactRow, 'name'>): string => row.name ?? C.noName;

const skipCounts = (skipped: CrmBulkResult['skipped']): Map<CrmSkipReason, number> =>
  skipped.reduce(
    (m, s) => m.set(s.reason, (m.get(s.reason) ?? 0) + 1),
    new Map<CrmSkipReason, number>(),
  );

/** Done and skipped counts, then one line per skip reason with its count. */
export function resultLines(result: CrmBulkResult): string[] {
  const head = P.bulk.result
    .replace('{done}', String(result.done.length))
    .replace('{skipped}', String(result.skipped.length));
  const reasons = [...skipCounts(result.skipped)].map(
    ([reason, n]) => `${C.skip[reason]} (${String(n)})`,
  );
  return [head, ...reasons];
}

const errorCodeSchema = z.enum([
  'handle_taken',
  'tag_name_taken',
  'view_name_taken',
  'invalid_field_value',
  'file_too_large',
  'too_many_rows',
  'not_csv',
  'empty_file',
]);

/** A refused write in clear words; anything else is the generic failure. */
export function contactErrorText(error: unknown): string {
  const code = errorCodeSchema.safeParse(apiErrorCode(error));
  return code.success ? C.errors[code.data] : C.errors.failed;
}
