import type { Tone } from '@ab/money';

// A state that needs the family is a tinted Pill, a passive one a Dot; AA-tested.
export const PILL: Readonly<Record<Tone, string>> = {
  ok: 'bg-ok-soft text-ok',
  act: 'bg-act-soft text-act',
  bad: 'bg-danger-soft text-danger',
  neutral: 'bg-neutral-soft text-ink-2',
};
