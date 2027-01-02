import { sharedCardLines } from '@ab/client-core';
import type { CourseCardView } from '@ab/shared';
import { courseDaysText } from '@/features/teaching/booking';
import { useClock, t, useViewerTz } from '@ab/web-kit';
import { cardLines, packageLines } from './card-text';

type Course = NonNullable<CourseCardView['course']>;
interface Row {
  /** Where two lines can read the same. */
  id?: string;
  text: string;
  tone: string;
}
type Weekly = Pick<Course, 'days' | 'tz'>;
const QUIET = 'text-ink-2';
const DAYS = 'font-semibold text-ink';
const OPEN = 'font-semibold text-act';

/** The expected end only when known. */
function packageRows(card: CourseCardView, tz: string): Row[] {
  const pkg = card.package ? packageLines(card.package, tz) : null;
  if (!pkg) return [];
  const end = pkg.end ? [{ text: pkg.end, tone: QUIET }] : [];
  return [{ text: pkg.line, tone: `${QUIET} tabular-nums` }, ...end];
}

function courseRows(course: Course, days: string): Row[] {
  const lines = cardLines(course);
  const unbooked = lines.unbooked ? [{ text: lines.unbooked, tone: OPEN }] : [];
  return [{ text: days, tone: DAYS }, { text: lines.teacher, tone: QUIET }, ...unbooked];
}

/** The courses of other students this one is on, then what the package still has to book. */
function sharedRows(card: CourseCardView, daysOf: (course: Weekly) => string): Row[] {
  const { courses, rest } = sharedCardLines(card, t.courseCard);
  const rows = courses.flatMap((c) => [
    { id: `days ${c.tz} ${c.text}`, text: daysOf(c), tone: DAYS },
    { id: `teacher ${c.tz} ${c.text}`, text: c.text, tone: QUIET },
  ]);
  return rest ? [...rows, { text: rest.text, tone: rest.isOpen ? OPEN : QUIET }] : rows;
}

/**
 * The card's lines (board CourseXWebPanel): the package, then its course and the shared ones in
 * the viewer's zone; before anything is booked, says so.
 */
export function CardSummary({ card }: { card: CourseCardView }) {
  const tz = useViewerTz();
  const clock = { ...useClock(), tz };
  const daysOf = (c: Weekly) => courseDaysText(c.days, c.tz, clock);
  const own = card.course ? courseRows(card.course, daysOf(card.course)) : [];
  const rows = [...packageRows(card, tz), ...own, ...sharedRows(card, daysOf)];
  return (
    <div className="grid gap-1 text-sm">
      {rows.map((row) => (
        <p key={row.id ?? row.text} className={row.tone}>
          {row.text}
        </p>
      ))}
    </div>
  );
}
