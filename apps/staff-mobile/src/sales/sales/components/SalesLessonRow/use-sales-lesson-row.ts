import { isRunningLesson } from '@ab/shared';
import { wallParts } from '@ab/schedule';
import { useWindowDimensions } from 'react-native';
import { dayLabel } from '@/calendar';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { t, useTheme, toneColors, useInset, useNow } from '@ab/mobile-kit';
import { lessonClock, rowSubtitle, studentNames, viewerDayHint } from '@/today';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { rowWords, showsStatus, timeWidth } from './row-words';
import type { SalesLessonRowProps } from './SalesLessonRow.types';

export function useSalesLessonRow(props: SalesLessonRowProps) {
  const { lesson, dated = false, hideStatus = false } = props;
  const { color } = useTheme();
  const { fontScale } = useWindowDimensions();
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const running = isRunningLesson(lesson, useNow());
  const text = useLessonStatusText();
  const time = lessonClock(lesson.starts_at, tz, cycle);
  const who = studentNames(lesson);
  // A `?date` (Riyadh) day: another day for the viewer is named (dated rows already say it).
  const hint = dated ? null : viewerDayHint(lesson.starts_at, tz);
  const subtitle = [hint, rowSubtitle(lesson)].filter(Boolean).join(' · ');
  const when = `${dayLabel(wallParts(lesson.starts_at, tz).date)} ${time}`;
  const label = t.lessons.sheet.openRow.replace('{names}', who);
  const status = showsStatus(running, lesson.status);
  const live = t.lessons.sheet.live;
  const words = rowWords({
    running,
    shown: status && !hideStatus,
    live: { word: live, tone: toneColors(color, 'ok').fg },
    own: {
      word: text.word(lesson.status),
      tone: toneColors(color, text.look(lesson.status).tone).fg,
    },
  });
  const spoken = rowWords({ running, shown: status, live, own: text.label(lesson.status) });
  return {
    inset: useInset(),
    opens: props.onOpen !== undefined,
    open: () => props.onOpen?.(lesson),
    line: {
      time,
      timeWidth: timeWidth(cycle, fontScale),
      who,
      subtitle,
      words,
    },
    label: dated ? `${label} · ${when}` : label,
    hint: `${when} · ${spoken.join(' · ')} · ${subtitle}`,
  };
}
