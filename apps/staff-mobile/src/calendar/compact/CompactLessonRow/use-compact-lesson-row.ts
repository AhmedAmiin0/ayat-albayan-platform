import { shownStatus } from '@ab/client-core';
import { wallParts } from '@ab/schedule';
import { isRunningLesson } from '@ab/shared';
import { useWindowDimensions } from 'react-native';
import { t, toneColors, useNow, useTheme } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { lessonClock, rowSubtitle, studentNames, viewerDayHint } from '@/today';
import { dayLabel } from '@/calendar/lib/week';
import { rowSpoken, rowWords } from './compact-lesson-row.helpers';
import type { CompactLesson, CompactLessonRowProps } from './CompactLessonRow.types';

/** The clock column fits a 12-hour time; large text widens it, then shrinks the clock. */
const clockWidth = (cycle: '12' | '24', fontScale: number) =>
  (cycle === '12' ? 70 : 46) * Math.min(Math.max(fontScale, 1), 1.3);

const ownWord = <L extends CompactLesson>({ word, lesson }: CompactLessonRowProps<L>) =>
  word?.(lesson);

/** Like Today's row (docs/29 §4): the time, the names, the kind and teacher, the status words. */
export function useCompactLessonRow<L extends CompactLesson>(props: CompactLessonRowProps<L>) {
  const { lesson, onOpen, dated = false, hideStatus = false } = props;
  const { color } = useTheme();
  const { fontScale } = useWindowDimensions();
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const text = useLessonStatusText();
  const own = ownWord(props);
  const running = isRunningLesson(lesson, useNow());
  const words = { status: shownStatus(lesson), running, text, own };
  const time = lessonClock(lesson.starts_at, tz, cycle);
  // A `?date` (Riyadh) day: another day for the viewer is named (dated rows already say it).
  const hint = dated ? null : viewerDayHint(lesson.starts_at, tz);
  const subtitle = [hint, rowSubtitle(lesson)].filter(Boolean).join(' · ');
  const when = `${dayLabel(wallParts(lesson.starts_at, tz).date)} ${time}`;
  const label = t.lessons.sheet.openRow.replace('{names}', studentNames(lesson));
  return {
    time,
    timeWidth: clockWidth(cycle, fontScale),
    who: studentNames(lesson),
    subtitle,
    label: dated ? `${label} · ${when}` : label,
    hint: `${when} · ${rowSpoken({ ...words, hideStatus })} · ${subtitle}`,
    words: rowWords({ ...words, hideStatus }).map((w) => ({
      word: w.word,
      ink: toneColors(color, w.tone).fg,
    })),
    press: onOpen ? () => onOpen(lesson) : undefined,
  };
}
