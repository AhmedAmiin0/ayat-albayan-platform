import { knownApiCode } from '@ab/client-core';
import { t } from '@ab/web-kit';

/** A refused meta-apps write in words (409 meta_app_in_use…), else the generic retry text. */
export function metaAppErrorText(error: unknown): string {
  const texts: Readonly<Record<string, string | undefined>> = t.metaApps.errors;
  return texts[knownApiCode(error, texts) ?? 'generic'] ?? t.metaApps.errors.generic;
}
