import { useServerNow } from '@ab/client-core';
import { weekDates } from '@ab/time';
import type { LessonView, OverviewTeacher } from '@ab/schedule';
import { useNarrow, t, teacherLabel, cn, useViewerTz } from '@ab/web-kit';
import { LessonChipList } from '@/features/teaching/schedule/lesson/LessonChip';
import { teacherRows } from '@/features/teaching/schedule/lesson/lessons';
import { boardRows, hoursText, teacherDay } from '@/features/teaching/schedule/overview';
import { ScheduleTrack } from './ScheduleTrack';
import { TeacherCell } from './TeacherCell';
import { WeekAgenda } from './WeekAgenda';
import { WeekGridHead } from './WeekGridHead';

export interface WeekGridProps {
  /** Saturday of the Riyadh week. */
  week: string;
  /** Today's Riyadh date (tinted column). */
  today: string;
  lessons: readonly LessonView[];
  onOpen: (lesson: LessonView) => void;
  /**
   * The all-teachers calendar: one row per teacher here, lessons or not, with their cell and each
   * day's track. Without it, rows come from the lessons (a single teacher's own week).
   */
  teachers?: readonly OverviewTeacher[];
  /** Free time counts from now on. */
  now?: Date;
}

interface Row {
  id: string;
  name: string;
  teacher: OverviewTeacher | null;
  days: Map<string, LessonView[]>;
  photo: string | null | undefined;
}

const dayOf = (row: Row, day: string): LessonView[] => row.days.get(day) ?? [];

/** The grid's rows; days in `tz`, the viewer's zone. */
function rowsOf(
  lessons: readonly LessonView[],
  teachers: readonly OverviewTeacher[] | undefined,
  tz: string,
): Row[] {
  if (teachers) {
    return boardRows(teachers, lessons, tz).map((r) => ({
      ...r,
      id: r.teacher.id,
      name: teacherLabel(r.teacher),
    }));
  }
  return teacherRows(lessons, tz).map((r) => ({
    id: r.teacher.id,
    name: teacherLabel(r.teacher),
    teacher: null,
    days: r.days,
    photo: r.teacher.avatar_url,
  }));
}

/**
 * 7 Riyadh days across, one row per teacher (R-SCH-01): a real table, the double gold rule on
 * top (docs/07 §5), today tinted. It scrolls sideways inside the page under ~900px.
 */
export function WeekGrid({ week, today, lessons, onOpen, teachers, now: pinned }: WeekGridProps) {
  const serverNow = useServerNow();
  const now = pinned ?? serverNow;
  const days = weekDates(week);
  const rows = rowsOf(lessons, teachers, useViewerTz());
  if (useNarrow()) return <WeekAgenda days={days} today={today} rows={rows} onOpen={onOpen} />;
  return (
    // Below lg the grid scrolls sideways: the end fade (as on the nav row) says more columns exist.
    <div className="ab-fade-end -mx-1 overflow-x-auto ps-5 pe-10 lg:px-1 lg:[mask-image:none]">
      <table
        aria-label={t.schedule.grid}
        className={cn(
          'w-full table-fixed border-collapse text-sm',
          teachers ? 'min-w-[1040px]' : 'min-w-[920px]',
        )}
      >
        <WeekGridHead days={days} today={today} wide={teachers !== undefined} />
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-rule align-top">
              <th scope="row" className="px-2 py-2.5 text-start font-semibold">
                {row.teacher ? (
                  <TeacherCell teacher={row.teacher} now={now} photo={row.photo} />
                ) : (
                  row.name
                )}
              </th>
              {days.map((day) => (
                <td key={day} className={cn('px-1 py-1.5', day === today && 'bg-gold-wash/40')}>
                  {row.teacher && (
                    <DayFacts teacher={row.teacher} day={day} lessons={dayOf(row, day)} now={now} />
                  )}
                  <LessonChipList lessons={row.days.get(day) ?? []} onOpen={onOpen} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface DayFactsProps {
  teacher: OverviewTeacher;
  day: string;
  lessons: readonly LessonView[];
  now: Date;
}

function DayFacts({ teacher, day, lessons, now }: DayFactsProps) {
  const facts = teacherDay(teacher, { day, lessons, now, tz: useViewerTz() });
  if (facts.dayOff) {
    return (
      <p className="mb-1 border-s-2 border-danger ps-1.5 text-2xs text-ink-2">
        {[t.schedule.dayOff, facts.dayOff.reason].filter(Boolean).join(' · ')}
      </p>
    );
  }
  if (facts.windows.length === 0 && facts.off.length === 0 && facts.ticks.length === 0) return null;
  return (
    <div className="mb-1 grid gap-0.5">
      <ScheduleTrack windows={facts.windows} off={facts.off} ticks={facts.ticks} className="h-3" />
      {facts.freeMin > 0 && (
        <span className="text-2xs text-ink-3 tabular-nums">
          {t.schedule.freeTotal.replace('{h}', hoursText(facts.freeMin))}
        </span>
      )}
    </div>
  );
}
