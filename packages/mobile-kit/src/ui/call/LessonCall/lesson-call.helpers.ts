import { localeDir, type Locale } from '@ab/core';
import { fillSlots } from '@ab/client-core';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { callScreenSize } from '@ab/catalog';
import { clockOf, engineHourCycle, resolveHourCycle, uses24FromHourCycle } from '@ab/time';
import type { CallTexts, LessonCallProps } from './LessonCall.types';

// The lock-screen activity mounts this screen alone, with no app providers and before the app's
// own locale has booted, so its words come from the bundle of `props.locale`, not the kit's `t`.
const WORDS = { ar: ar.lessonCall, en: en.lessonCall };

type TextInput = Omit<LessonCallProps, 'scheme' | 'onAnswer' | 'onDecline'>;

const callWordsOf = (locale: Locale) => WORDS[locale];

/** The chip's clock: the start in the viewer's zone, in the phone's own 12/24 h cycle. */
function startClock(p: Pick<TextInput, 'startsAt' | 'timeZone' | 'locale'>): string {
  const cycle = resolveHourCycle('auto', uses24FromHourCycle(engineHourCycle()));
  return clockOf(new Date(p.startsAt), { tz: p.timeZone, cycle, locale: p.locale });
}

// An honorific before the name (Ustadh, Sheikh, Dr.) is not the name's first letter.
const TITLE = /^(?:[أد][./]\s*|(?:الشيخة?|أستاذة?)\s+)/u;

/** The name's first letter after any title; a name that is only a title keeps its own letter. */
function initialOf(name: string): string {
  const bare = name.replace(TITLE, '').trim();
  return Array.from(bare.length > 0 ? bare : name)[0] ?? '';
}

/** How far the arch scales to fit a screen `height` pt tall at the phone's text size. */
export function archFit(height: number, fontScale: number): number {
  const { arch, fit } = callScreenSize;
  const room = (height - fit.rest * fontScale) / arch.height;
  return Math.min(1, Math.max(fit.floor, room));
}

/** Every string of the screen and its direction, from the props alone. */
export function callTexts(p: TextInput): CallTexts {
  const words = callWordsOf(p.locale);
  const name = p.callerName.trim();
  return {
    words,
    dir: localeDir(p.locale),
    name,
    letter: initialOf(name),
    subtitle: words.ringsYou[p.direction],
    chip: fillSlots(words.chip, { time: startClock(p), type: p.lessonLabel }),
    footnote: fillSlots(words.footnote, { seconds: p.ringSeconds }),
  };
}
