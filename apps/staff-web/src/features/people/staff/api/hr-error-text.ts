import { apiErrorCode, type FormMessages } from '@ab/client-core';
import {
  HR_PART_NEEDS_ERROR,
  HR_PART_NOT_BUILT,
  HR_PART_OFF,
  staffErrorSchema,
  staffPaperErrorSchema,
} from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const W = t.hr.settingsPage;
const partErrorSchema = z.enum([HR_PART_NEEDS_ERROR, HR_PART_NOT_BUILT, HR_PART_OFF]);
/** Every write here that asks for one more right asks for staff.papers. */
const RIGHT_NOT_HELD = 'permission_not_held';
const knownCode = z.union([
  staffErrorSchema,
  staffPaperErrorSchema,
  partErrorSchema,
  z.literal(RIGHT_NOT_HELD),
]);

/** What the server refuses by name, in words; the forms read the same texts. */
export const HR_ERROR_TEXT: Readonly<Record<z.infer<typeof knownCode>, string>> = {
  ...t.hr.staff.errors,
  ...t.hr.papers.errors,
  [HR_PART_NEEDS_ERROR]: W.needsFirst,
  [HR_PART_NOT_BUILT]: W.notBuilt,
  [HR_PART_OFF]: W.partOff,
  [RIGHT_NOT_HELD]: t.users.needsRight['staff.papers'],
};

/** A refused or failed write in words, `own` ones first; null while there is no error. */
export function hrErrorText(error: unknown, own: FormMessages = {}): string | null {
  if (error === null) return null;
  const code = knownCode.safeParse(apiErrorCode(error));
  return code.success ? (own[code.data] ?? HR_ERROR_TEXT[code.data]) : W.saveError;
}
