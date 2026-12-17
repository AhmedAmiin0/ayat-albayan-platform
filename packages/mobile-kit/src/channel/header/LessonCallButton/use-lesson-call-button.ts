import { callButtonLines } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useClockCycle } from '../../../lib/clock/clock-store/clock-store';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';
import type { LessonCallButtonProps, LessonCallButtonView } from './LessonCallButton.types';

const FIELDS = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** The button's words and state from the window; a press opens the lesson it names. */
export function useLessonCallButton(p: LessonCallButtonProps): LessonCallButtonView {
  const cycle = useClockCycle();
  const timeText = (iso: string) =>
    dateClockText(new Date(iso), { tz: p.tz, locale, cycle }, FIELDS);
  const lines = callButtonLines(p.state, { words: t.lessonLive.call, timeText });
  const press = () => {
    if (lines.lessonId) p.onCall(lines.lessonId);
  };
  return {
    label: lines.label,
    note: lines.note,
    disabled: !lines.enabled || p.busy === true,
    press,
  };
}
