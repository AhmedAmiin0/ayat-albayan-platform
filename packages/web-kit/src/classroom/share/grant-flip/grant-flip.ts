import { REQUEST_TEXT } from '@ab/web-kit/classroom/share/request-text';
import type { RequestKind } from '@ab/web-kit/classroom/share/share-messages';
import type { Flip, FlipEffects } from './grant-flip.types';

const turnedOn = (f: Flip): boolean => f.now && !f.was;
const lostNotice = (f: Flip): boolean => !f.now && f.was && f.what !== 'open';
const announces = (what: RequestKind, asked: FlipEffects['asked']): boolean =>
  what === 'screen' || asked[what] === 'pending';

function grant(what: RequestKind, fx: FlipEffects): void {
  if (announces(what, fx.asked)) fx.setNotice(REQUEST_TEXT[what].allowed);
  fx.dispatch({ kind: 'granted', what });
}

/** A grant turning on ends my request of that kind; screen and draw losing it clear the notice. */
export function applyFlip(f: Flip, fx: FlipEffects): void {
  if (turnedOn(f)) grant(f.what, fx);
  if (lostNotice(f)) fx.setNotice(null);
}
