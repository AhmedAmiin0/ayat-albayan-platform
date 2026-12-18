import type { WindowLeft } from '@ab/client-core';
import { t } from '@ab/mobile-kit';

const c = t.inbox.composer;

/** Under this many hours the dot turns to the act colour: the reply is due soon. */
export const SOON_HOURS = 2;

/** The short chip and the whole sentence a screen reader hears; after 24 h a template only. */
export function hintWords(left: WindowLeft | null): { short: string; spoken: string } {
  if (left === null) return { short: c.windowTemplateOnly, spoken: c.windowTemplateOnly };
  const hours = String(left.hours);
  return {
    short: c.windowLeft.replace('{hours}', hours),
    spoken: c.windowHint.replace('{hours}', hours).replace('{minutes}', String(left.minutes)),
  };
}
