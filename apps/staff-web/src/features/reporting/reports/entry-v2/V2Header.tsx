import { fillSlots } from '@ab/client-core';
import { lessonWhenAt, type ReportFormEntry, type ReportFormLesson } from '@ab/shared';
import { Ltr, useClock, t, teacherLabel } from '@ab/web-kit';

export interface V2HeaderProps {
  lesson: ReportFormLesson;
  entry: ReportFormEntry;
  /** The viewer's zone, as the rest of the page shows times. */
  tz: string;
}

function lessonChip(entry: ReportFormEntry): string {
  const n = entry.lesson_no;
  const total = entry.package?.lessons_total;
  return total
    ? fillSlots(t.reports.v2.lessonOf, { n, total })
    : fillSlots(t.reports.v2.lessonNo, { n });
}

const CHIP = 'rounded-full bg-sunk px-2.5 py-1 text-xs text-ink-2';

export function V2Header({ lesson, entry, tz }: V2HeaderProps) {
  const clock = useClock();
  const { student } = entry;
  const when = lessonWhenAt(new Date(lesson.starts_at), { tz, ...clock });
  return (
    <header className="grid gap-2 border-b border-rule pb-3">
      <p className="text-body text-ink-2">
        <span className="font-semibold text-ink">{student.name}</span> · <Ltr>{student.code}</Ltr>
      </p>
      <ul className="flex flex-wrap gap-1.5" aria-label={t.reports.identity}>
        <li className={CHIP}>{lessonChip(entry)}</li>
        <li className={CHIP}>{when}</li>
        <li className={CHIP}>
          {fillSlots(t.reports.v2.teacherChip, { name: teacherLabel(lesson.teacher) })}
        </li>
      </ul>
      <p className="text-xs text-ink-3">{t.reports.v2.autoFilled}</p>
    </header>
  );
}
