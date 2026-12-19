import { knownApiCode } from '@ab/client-core';
import { t } from '../../../lib/i18n/i18n';

/** The gate's refusal codes (docs/79 §2) in words; anything else is the plain error. */
export function ringRefusalText(error: unknown): string {
  const words: Readonly<Record<string, string | undefined>> = t.lessonCall.refusal;
  return words[knownApiCode(error, words) ?? ''] ?? t.common.error;
}
