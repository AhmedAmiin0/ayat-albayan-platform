import type { ClockCycle } from '@ab/time';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { t, toneColors, type, useTheme } from '@ab/mobile-kit';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { lessonClock, rowSubtitle, studentNames, viewerDayHint } from '@/today/lib/lesson-text';
import type { TodayLesson } from '@/today/lib/today-lesson';
import type { LessonRowProps } from './LessonRow.types';

type Color = ReturnType<typeof useTheme>['color'];

const rowStyles = (color: Color, tone: string, look: { compact: boolean; cycle: ClockCycle }) => ({
  pressStyle: ({ pressed }: { pressed: boolean }) => ({
    minHeight: look.compact ? 52 : 62,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingVertical: 8,
    opacity: pressed ? 0.6 : 1,
  }),
  timeStyle: {
    width: look.cycle === '12' ? 70 : 46,
    fontFamily: type.ui[600],
    fontSize: 15,
    lineHeight: 22,
    color: look.compact ? color.ink3 : color.ink2,
    fontVariant: ['tabular-nums' as const],
  },
  namesStyle: {
    fontFamily: type.ui[look.compact ? 500 : 600],
    fontSize: look.compact ? 14 : 15,
    lineHeight: 24,
    color: look.compact ? color.ink2 : color.ink,
  },
  subtitleStyle: { fontFamily: type.ui[400], fontSize: 12, lineHeight: 18, color: color.ink3 },
  dotStyle: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: tone },
  statusStyle: {
    flexShrink: 1,
    fontFamily: type.ui[500],
    fontSize: 12,
    lineHeight: 18,
    color: tone,
  },
});

export function useLessonRow<L extends TodayLesson>(props: LessonRowProps<L>) {
  const { lesson, onOpen, compact = false } = props;
  const { color } = useTheme();
  const statusText = useLessonStatusText();
  const tone = toneColors(color, statusText.look(lesson.status).tone).fg;
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const time = lessonClock(lesson.starts_at, tz, cycle);
  // A `?date` (Riyadh) day: a lesson on another day for the viewer names that day first.
  const hint = viewerDayHint(lesson.starts_at, tz);
  const names = studentNames(lesson);
  const status = statusText.word(lesson.status);
  return {
    time,
    names,
    status,
    subtitle: [hint, rowSubtitle(lesson)].filter(Boolean).join(' · '),
    a11yLabel: t.today.openLesson
      .replace('{time}', time)
      .replace('{names}', names)
      .replace('{status}', status),
    open: () => onOpen(lesson),
    ...rowStyles(color, tone, { compact, cycle }),
  };
}
