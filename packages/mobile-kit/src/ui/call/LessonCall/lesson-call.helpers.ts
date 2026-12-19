import { localeDir, type Locale } from '@ab/core';
import { fillSlots } from '@ab/client-core';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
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

/** Every string of the screen and its direction, from the props alone. */
export function callTexts(p: TextInput): CallTexts {
  const words = callWordsOf(p.locale);
  const name = p.callerName.trim();
  return {
    words,
    dir: localeDir(p.locale),
    name,
    letter: Array.from(name)[0] ?? '',
    avatarLabel: fillSlots(words.avatarLabel, { name }),
    subtitle: words.ringsYou[p.direction],
    chip: fillSlots(words.chip, { time: startClock(p), type: p.lessonLabel }),
    footnote: fillSlots(words.footnote, { seconds: p.ringSeconds }),
  };
}
