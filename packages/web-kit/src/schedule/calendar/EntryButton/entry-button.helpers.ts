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

// A short block still has a 44px target: it grows over the next slot and rises on hover/focus. A
// line that does not fit wraps into a second column, which the gap (wider than the padding) keeps
// outside the box: it is hidden, never sliced.
const WEEK_BLOCK =
  `${BASE} absolute flex min-h-11 flex-col flex-wrap content-start gap-x-2 py-0.5 text-2xs`;
const RAISE = 'hover:z-10 focus-visible:z-10';
export const SHAPE: Readonly<Record<EntryShape, string>> = {
  block: `${WEEK_BLOCK} px-1.5 ${RAISE}`,
  stacked: `${WEEK_BLOCK} px-1 ${RAISE}`,
  line: `${BASE} flex min-h-11 w-full items-center gap-1 px-1 text-2xs`,
  row: `${BASE} grid min-h-11 w-full gap-0.5 px-3 py-2 text-sm`,
};

/** The teacher and the status word under the first line; a month line has room for one line. */
export const SHOWS_MORE: Readonly<Record<EntryShape, boolean>> = {
  block: true,
  stacked: true,
  line: false,
  row: true,
};

/** A narrow block gives the time its own line; the glyph and the students take the next one. */
export const OWN_TITLE_LINE: Readonly<Record<EntryShape, boolean>> = {
  block: false,
  stacked: true,
  line: false,
  row: false,
};

/** The digits alone: a narrow block has no room for AM or PM, which the hour axis shows. */
export const digitsOf = (time: string): string => time.split(' ', 1).join('');

/** The students beside the glyph; a month line names the teacher after them. */
export const STUDENTS: Readonly<Record<EntryShape, (entry: CalendarEntry) => string>> = {
  block: (entry) => entry.title,
  stacked: (entry) => entry.title,
  line: (entry) => `${entry.title} · ${entry.detail}`,
  row: (entry) => entry.title,
};

/** One line of a block: full width, cut with an ellipsis. */
export const LINE = 'w-full min-w-0 truncate';
export const TIME = 'font-semibold tabular-nums';
