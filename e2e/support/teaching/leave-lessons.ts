import { setSetting } from '../core/messages';
import {
  addDays,
  nextWeekSaturday,
  resetAbrar,
  riyadh,
  seedFamily,
  seedLesson,
  setAvailability,
  withSql,
} from '../core/schedule';
import { dropTeacher, insertTeacher } from '../people/admin-extra';

// One teacher away next Sunday with a lesson of two girls, and a teacher who is free then
// (docs/81-hr.md §5). Every person here is invented.

const SUNDAY = 0;
const HOURS: [number, string, string][] = [[SUNDAY, '14:00', '20:00']];

interface SeededLesson {
  id: string;
  student: string;
  startsAt: Date;
}

export interface LeaveScene {
  /** The teacher who is away: the e2e account `teacher`. */
  teacherId: string;
  standIn: { id: string; name: string };
  sunday: string;
  covered: SeededLesson;
  kept: SeededLesson;
}

export const setLeavePart = async (on: boolean): Promise<void> => {
  await setSetting('hr_enabled', on);
  await setSetting('hr_leave_lessons_enabled', on);
};

async function lessonAt(
  startsAt: Date,
  { teacherId, student }: { teacherId: string; student: string },
): Promise<SeededLesson> {
  const family = await seedFamily(`أم ${student}`, [student]);
  const studentId = family.studentIds[0] ?? '';
  await withSql(
    (sql) => sql`update public.students
      set gender = 'female', program = 'quran', status = 'active', teacher_id = ${teacherId}
      where id = ${studentId}`,
  );
  return {
    id: await seedLesson({ teacherId, studentId, startsAt, minutes: 45 }),
    student,
    startsAt,
  };
}

export async function seedLeaveScene(): Promise<LeaveScene> {
  const stamp = Date.now() % 100_000;
  const teacherId = await resetAbrar();
  const sunday = addDays(nextWeekSaturday(), 1);
  const name = `بديلة تجربة ${stamp}`;
  const standInId = await insertTeacher({ name });
  await setAvailability(teacherId, HOURS);
  await setAvailability(standInId, HOURS);
  const at = (time: string, student: string) =>
    lessonAt(riyadh(sunday, time), { teacherId, student });
  return {
    teacherId,
    standIn: { id: standInId, name },
    sunday,
    covered: await at('15:00', `نور تجربة ${stamp}`),
    kept: await at('17:00', `ضحى تجربة ${stamp}`),
  };
}

/** The leave itself, for a spec that does not type it into the form; its id. */
export const addLeave = ({ teacherId, sunday }: LeaveScene): Promise<string> =>
  withSql(async (sql) => {
    const [row] = await sql<{ id: string }[]>`
      insert into public.teacher_time_off (teacher_id, starts_at, ends_at)
      values (${teacherId}, ${riyadh(sunday, '01:00')}, ${riyadh(addDays(sunday, 1), '01:00')})
      returning id`;
    if (!row) throw new Error('time off not written');
    return row.id;
  });

export async function dropLeaveScene({ standIn }: LeaveScene): Promise<void> {
  await setLeavePart(false);
  await resetAbrar();
  await dropTeacher(standIn.id);
}

/** Who has the open lesson of this student, and at which instant. */
export const openLessonOf = ({ student }: SeededLesson) =>
  withSql(
    (sql) => sql<{ teacher_id: string; starts_at: Date }[]>`
      select l.teacher_id, l.starts_at from public.lessons l
      join public.lesson_students ls on ls.lesson_id = l.id
      join public.students s on s.id = ls.student_id
      where s.name = ${student} and l.status in ('scheduled', 'confirmed')`,
  );
