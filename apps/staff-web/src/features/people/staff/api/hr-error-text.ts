import { apiErrorCode } from '@ab/client-core';
import {
  HR_PART_NEEDS_ERROR,
  staffErrorSchema,
  staffPaperErrorSchema,
  type StaffError,
  type StaffPaperError,
} from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const W = t.hr.settingsPage;

/** What the server refuses by name, in words; the forms read the same texts. */
export const HR_ERROR_TEXT: Readonly<
  Record<StaffError | StaffPaperError | typeof HR_PART_NEEDS_ERROR, string>
> = {
  ...t.hr.staff.errors,
  ...t.hr.papers.errors,
  [HR_PART_NEEDS_ERROR]: W.needsFirst,
};
const knownCode = z.union([
  staffErrorSchema,
  staffPaperErrorSchema,
  z.literal(HR_PART_NEEDS_ERROR),
]);

/** A refused or failed write in words; null while there is no error. */
export function hrErrorText(error: unknown): string | null {
  if (error === null) return null;
  const code = knownCode.safeParse(apiErrorCode(error));
  return code.success ? HR_ERROR_TEXT[code.data] : W.saveError;
}
