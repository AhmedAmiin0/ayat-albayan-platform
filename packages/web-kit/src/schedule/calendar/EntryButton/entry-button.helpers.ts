import type { Tone } from '@ab/money';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';
import type { EntryShape } from './EntryButton.types';

// docs/07 §6: the status tone tints the block and its inline-start edge; the nuqta glyph and the
// word carry the state. Literal class strings so Tailwind's scanner sees them.
export const TONE_FILL: Readonly<Record<Tone, string>> = {
  ok: 'border-s-ok bg-ok-soft',
  act: 'border-s-act bg-act-soft',
  bad: 'border-s-danger bg-danger-soft',
  neutral: 'border-s-rule-strong bg-neutral-soft',
};

export const TONE_INK: Readonly<Record<Tone, string>> = {
  ok: 'text-ok',
  act: 'text-act',
  bad: 'text-danger',
  neutral: 'text-ink-2',
};

const BASE =
  'min-w-0 overflow-hidden rounded-sm border border-rule border-s-4 text-start text-ink ' +
  'transition-colors hover:border-rule-strong';

// A short block still has a 44px target: it grows over the next slot and rises on hover/focus.
export const SHAPE: Readonly<Record<EntryShape, string>> = {
  block: `${BASE} absolute grid min-h-11 content-start gap-px px-1.5 py-1 text-2xs hover:z-10 focus-visible:z-10`,
  line: `${BASE} flex min-h-11 w-full items-center gap-1 px-1 text-2xs sm:min-h-8`,
  row: `${BASE} grid min-h-11 w-full gap-0.5 px-3 py-2 text-sm`,
};

/** The teacher and the status word under the first line; a month line has room for one line. */
export const SHOWS_MORE: Readonly<Record<EntryShape, boolean>> = {
  block: true,
  line: false,
  row: true,
};

/** A month line names the teacher after the students on its one line. */
export const FIRST_LINE: Readonly<Record<EntryShape, (entry: CalendarEntry) => string>> = {
  block: (entry) => entry.title,
  line: (entry) => `${entry.title} · ${entry.detail}`,
  row: (entry) => entry.title,
};
