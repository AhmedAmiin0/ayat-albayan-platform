import type { Tone } from '@ab/money';

/** The mark's colour per tone (literal classes, so Tailwind's scanner sees them). */
export const MARK_TONE: Readonly<Record<Tone, string>> = {
  ok: 'text-ok',
  act: 'text-act',
  bad: 'text-danger',
  neutral: 'text-ink-2',
};
