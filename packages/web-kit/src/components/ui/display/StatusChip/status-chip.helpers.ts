import type { Tone } from '@ab/money';

// docs/07 §6 Status chip: nuqta glyph + ar.json word (+ tone colour). Literal class strings so
// Tailwind's scanner sees them. `bad` uses the danger utilities; there is no text-bad.
export const toneClass: Record<Tone, string> = {
  ok: 'bg-ok-soft text-ok border-ok/25',
  act: 'bg-act-soft text-act border-act/25',
  bad: 'bg-danger-soft text-danger border-danger/25',
  neutral: 'bg-neutral-soft text-ink-2 border-ink-2/25',
};
