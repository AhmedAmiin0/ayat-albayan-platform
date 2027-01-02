import { knownApiCode, type PickedFile } from '@ab/client-core';
import { staffPaperErrorSchema, staffPaperUploadSchema } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { isOffline } from '@/core/lib/money/payment-errors';

const TEXTS = t.hr.papers.errors;
const M = t.hr.phone.papers;

const wordsOf = (code: unknown, otherwise: string): string => {
  const known = staffPaperErrorSchema.safeParse(code);
  return known.success ? TEXTS[known.data] : otherwise;
};

/** Why a paper was not sent. Without an answer it may still have arrived. */
export const sendFailure = (error: unknown): string =>
  isOffline(error) ? M.offline : wordsOf(knownApiCode(error, TEXTS), M.sendFailed);

/** What is wrong with a picked file, by the rule the server asks again; null when nothing is. */
export function fileProblem({ mime, size }: Pick<PickedFile, 'mime' | 'size'>): string | null {
  const checked = staffPaperUploadSchema.safeParse({ mime, size });
  return checked.success
    ? null
    : wordsOf(checked.error.issues[0]?.message, TEXTS.paper_not_uploaded);
}
