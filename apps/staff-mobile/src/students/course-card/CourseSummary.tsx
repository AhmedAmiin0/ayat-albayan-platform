import { sharedCardLines } from '@ab/client-core';
import type { CourseCardView } from '@ab/shared';
import { View } from 'react-native';
import { AppText, t, type, useTheme } from '@ab/mobile-kit';
import { useViewerClock } from '@/core/lib/clock';
import { daysText } from '@/sales-course';
import { cardLines } from './card-text';
import { PackageHead } from './PackageHead';

type Course = NonNullable<CourseCardView['course']>;
type Weekly = Pick<Course, 'days' | 'tz'>;
interface Line {
  /** Where two lines can read the same. */
  id?: string;
  text: string;
  tone: 'ink' | 'ink2' | 'act';
}

function ownLines(course: Course | null, daysOf: (c: Weekly) => string): Line[] {
  if (!course) return [];
  const { teacher, unbooked } = cardLines(course);
  const open = unbooked ? [{ text: unbooked, tone: 'act' as const }] : [];
  return [{ text: daysOf(course), tone: 'ink' }, { text: teacher, tone: 'ink2' }, ...open];
}

/** The courses of other students this one is on, then what the package still has to book. */
function sharedLines(card: CourseCardView, daysOf: (c: Weekly) => string): Line[] {
  const { courses, rest } = sharedCardLines(card, t.courseCard);
  const lines = courses.flatMap((c): Line[] => [
    { id: `days ${c.tz} ${c.text}`, text: daysOf(c), tone: 'ink' },
    { id: `teacher ${c.tz} ${c.text}`, text: c.text, tone: 'ink2' },
  ]);
  return rest ? [...lines, { text: rest.text, tone: rest.isOpen ? 'act' : 'ink2' }] : lines;
}

/** Before anything is booked the card says so. */
export function CourseSummary({ card }: { card: CourseCardView }) {
  const { color } = useTheme();
  const viewer = useViewerClock();
  const size = type.size.sm;
  const font = { fontFamily: type.ui[500], fontSize: size, lineHeight: type.lineHeight(size) };
  const daysOf = (c: Weekly) => daysText(c.days, c.tz, viewer);
  const lines = [...ownLines(card.course, daysOf), ...sharedLines(card, daysOf)];
  return (
    <View style={{ gap: card.course ? 4 : 8 }}>
      {card.package ? <PackageHead pkg={card.package} /> : null}
      {lines.map(({ id, text, tone }) => (
        <AppText key={id ?? text} style={{ ...font, color: color[tone] }}>
          {text}
        </AppText>
      ))}
    </View>
  );
}
