import type { Tone } from '@ab/money';
import type { Look } from './StatusMark.types';

/** Needs the family (act) or went wrong (bad): a tinted pill; done or passive: a dot. */
export const LOOK: Readonly<Record<Tone, Look>> = {
  act: 'pill',
  bad: 'pill',
  ok: 'dot',
  neutral: 'dot',
};
