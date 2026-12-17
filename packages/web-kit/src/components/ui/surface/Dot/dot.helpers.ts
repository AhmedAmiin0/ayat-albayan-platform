import type { Tone } from '@ab/money';

export const DOT: Readonly<Record<Tone, string>> = {
  ok: 'bg-ok',
  act: 'bg-act',
  bad: 'bg-danger',
  neutral: 'bg-ink-3',
};
