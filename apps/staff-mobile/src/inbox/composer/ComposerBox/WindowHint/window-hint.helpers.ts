import { crmWindowChipText, crmWindowOpenText } from '@ab/client-core';
import type { ReplyWindow } from '@ab/shared';
import { t } from '@ab/mobile-kit';

/** Under this many hours the dot turns to the act colour: the reply is due soon. */
const SOON_HOURS = 2;

interface HintWords {
  short: string;
  spoken: string;
  soon: boolean;
}

const templateOnly = (): HintWords => {
  const only = t.inbox.composer.windowTemplateOnly;
  return { short: only, spoken: only, soon: true };
};

const open = (w: Extract<ReplyWindow, { kind: 'open' }>): HintWords => ({
  short: crmWindowChipText(t.crm.inbox.window, w),
  spoken: crmWindowOpenText(t.crm.inbox.window, w),
  soon: w.hoursLeft < SOON_HOURS,
});

/** The short chip and the whole sentence a screen reader hears; after 24 h a template only. */
export const hintWords = (w: ReplyWindow): HintWords =>
  w.kind === 'open' ? open(w) : templateOnly();
