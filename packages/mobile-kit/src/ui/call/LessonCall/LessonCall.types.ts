import type { CallPalette } from '@ab/catalog';
import type { Locale } from '@ab/core';
import type ar from '@ab/shared/i18n/ar.json';
import type { LessonCallDirection } from '@ab/schedule';

/** The call screen's look: the dark green-and-gold board or the light one (docs/79 §4). */
export type CallScheme = 'light' | 'dark';

/**
 * What the lock-screen activity hands the kit screen (docs/79 §4): the push's fields, the
 * viewer's locale (start/end, never hard RTL) and time zone, and the theme picked from the app's
 * saved appearance before the phone's.
 */
export interface LessonCallProps {
  callerName: string;
  direction: LessonCallDirection;
  /** UTC instant; the chip formats it in `timeZone`. */
  startsAt: string;
  lessonLabel: string;
  ringSeconds: number;
  scheme: CallScheme;
  locale: Locale;
  timeZone: string;
  onAnswer: () => void;
  onDecline: () => void;
}

/** The screen's words in one language (ar.json / en.json `lessonCall`). */
export type LessonCallWords = (typeof ar)['lessonCall'];

/** Every string of the screen, filled from the props (lesson-call.helpers). */
export interface CallTexts {
  words: LessonCallWords;
  dir: 'rtl' | 'ltr';
  name: string;
  letter: string;
  avatarLabel: string;
  subtitle: string;
  chip: string;
  footnote: string;
}

/** What every drawn part takes: the board's colours, and Reduce Motion. */
export interface CallPartProps {
  c: CallPalette;
  still: boolean;
}
