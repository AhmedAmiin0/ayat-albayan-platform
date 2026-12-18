import type { ReplyWindow } from '@ab/shared';
import { t } from '@ab/mobile-kit';

/** Under this many hours the dot turns to the act colour: the reply is due soon. */
export const SOON_HOURS = 2;

interface HintWords {
  short: string;
  spoken: string;
  soon: boolean;
}

const templateOnly = (): HintWords => {
  const only = t.inbox.composer.windowTemplateOnly;
  return { short: only, spoken: only, soon: true };
};

const open = (w: Extract<ReplyWindow, { kind: 'open' }>): HintWords => {
  const hours = String(w.hoursLeft);
  const words = t.crm.inbox.window;
  return {
    short: words.chip.replace('{hours}', hours),
    spoken: words.open.replace('{hours}', hours).replace('{minutes}', String(w.minutesLeft)),
    soon: w.hoursLeft < SOON_HOURS,
  };
};

/** The short chip and the whole sentence a screen reader hears; after 24 h a template only. */
export const hintWords = (w: ReplyWindow): HintWords =>
  w.kind === 'open' ? open(w) : templateOnly();
