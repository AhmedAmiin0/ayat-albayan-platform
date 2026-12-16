import type { ChannelMediaGroup } from '@ab/shared';
import { calendarDayText, dateClockText } from '@ab/time';
import { useClock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { HeadedGroup, MediaGroupsProps } from './MediaGroups.types';

const m = t.studentChannel.mediaTabs;
const DAY = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } as const;
const LESSON = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** Each group's heading: its day, its lesson's start, or «outside lessons». */
export function useMediaGroups({ groups, tz }: MediaGroupsProps): HeadedGroup[] {
  const clock = useClock();
  const headingOf = (g: ChannelMediaGroup): string => {
    if (g.day) return calendarDayText(g.day, clock.locale, DAY);
    const start = g.lesson?.starts_at;
    const when = start ? dateClockText(new Date(start), { tz, ...clock }, LESSON) : null;
    return when ? m.lessonOf.replace('{date}', when) : m.noLesson;
  };
  return groups.map((group) => ({ group, heading: headingOf(group) }));
}
