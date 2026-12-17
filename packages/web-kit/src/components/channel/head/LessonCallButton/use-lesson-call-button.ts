import { callButtonLines } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useId } from 'react';
import { useClock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LessonCallButtonProps, LessonCallButtonView } from './LessonCallButton.types';

const FIELDS = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** The button's words and state from the window; a press opens the lesson it names. */
export function useLessonCallButton(p: LessonCallButtonProps): LessonCallButtonView {
  const clock = useClock();
  const noteId = useId();
  const timeText = (iso: string) => dateClockText(new Date(iso), { tz: p.tz, ...clock }, FIELDS);
  const lines = callButtonLines(p.state, { words: t.lessonLive.call, timeText });
  const press = () => {
    if (lines.lessonId) p.onCall(lines.lessonId);
  };
  return {
    label: lines.label,
    note: lines.note,
    noteId,
    disabled: !lines.enabled || p.busy === true,
    press,
  };
}
