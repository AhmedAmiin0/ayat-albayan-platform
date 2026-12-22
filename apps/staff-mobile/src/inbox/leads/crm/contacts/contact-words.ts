import { LEAD_STATUSES, STUDENT_STATUSES } from '@ab/catalog';
import { maskContactPhone } from '@ab/client-core';
import {
  crmSkipReasonSchema,
  type CrmBulkResult,
  type CrmContactRow,
  type CrmContactStage,
} from '@ab/shared';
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

/** «New» is a lead's and a student's status: the filter alone says whose. */
const STAGE_OWNER = new Map([
  ['lead', P.filters.stageLead],
  ['student', P.filters.stageStudent],
]);

export const filterStageWord = (stage: CrmContactStage): string =>
  (STAGE_OWNER.get(stage.split(':')[0] ?? '') ?? '{stage}').replace('{stage}', stageWord(stage));

/** The board's masked number, «+966 55 ••• 4412», kept left to right in Arabic text. */
export const maskedPhone = (e164: string): string => ltr(maskContactPhone(e164));

/** Under the name: the masked number, else the first handle, else the no-number word. */
export function reachText(row: Pick<CrmContactRow, 'phones' | 'handles'>): string {
  const phone = row.phones[0];
  const handle = row.handles[0];
  if (phone !== undefined) return maskedPhone(phone);
  return handle === undefined ? C.noNumberYet : ltr(`@${handle.handle}`);
}

export const nameOf = (row: Pick<CrmContactRow, 'name'>): string => row.name ?? C.noName;

/** No chat applies to assigning and to chat lists alike, so the phone says only that. */
const SKIP_TEXTS = z
  .record(crmSkipReasonSchema, z.string())
  .readonly()
  .decode({ ...C.skip, no_chat: P.skip.no_chat });

/** The bar's one line: how many were done and how many skipped. */
export const resultHead = (result: CrmBulkResult): string =>
  P.bulk.result
    .replace('{done}', String(result.done.length))
    .replace('{skipped}', String(result.skipped.length));

/** Each skipped person by name with the reason. */
export const skippedLines = (result: CrmBulkResult, names: ReadonlyMap<string, string>): string[] =>
  result.skipped.map((s) =>
    P.bulk.skippedRow
      .replace('{name}', names.get(s.id) ?? C.noName)
      .replace('{reason}', SKIP_TEXTS[s.reason]),
  );
