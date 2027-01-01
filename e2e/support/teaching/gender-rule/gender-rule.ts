import { randomUUID } from 'node:crypto';
import {
  addDays,
  nextWeekSaturday,
  riyadh,
  seedFamily,
  seedLesson,
  setAvailability,
  withSql,
} from '../../core/schedule';
import { dropTeacher, insertTeacher } from '../../people/admin-extra';
import { TAG } from '../../sales/assistant-api';
import type { GirlRule, GirlsWorld, Trial, Written } from './gender-rule.types';

const SUNDAY = addDays(nextWeekSaturday(), 1);
const TZ = 'Asia/Riyadh';
/** Later than any booking horizon, so no background job adds lessons to a running rule. */
const FAR = addDays(SUNDAY, 7 * 20);
const NAMES = ['لمى', 'جنى', 'دانة', 'ريم', 'سارة', 'هند'];

/** Half an hour each Monday; the bookings of the spec are on Sunday. */
async function seedRule({ teacherId, studentId, from, to }: GirlRule): Promise<void> {
  await withSql(
    (sql) => sql`with r as (
      insert into public.schedule_rules
        (teacher_id, duration_min, start_time_local, tz, byday, starts_on, ends_on)
      values (${teacherId}, 30, '17:00', ${TZ}, '{1}', ${from}, ${to}) returning id)
      insert into public.schedule_rule_students (rule_id, student_id)
      select id, ${studentId}::uuid from r`,
  );
}

/** SQL, not the API: the rule under test would refuse to make these pairs. */
export async function seedGirls(): Promise<GirlsWorld> {
  const man = { name: `معلم الحلقات ${TAG}` };
  const manId = await insertTeacher({ ...man, gender: 'male' });
  const womanId = await insertTeacher({ name: `معلمة الحلقات ${TAG}` });
  await setAvailability(manId, [[0, '08:00', '22:00']]);
  const { guardianId, studentIds } = await seedFamily('أم لمى', NAMES);
  const nth = (index: number): string => studentIds[index] ?? '';
  const [inFile, inRule, inLesson] = [nth(0), nth(1), nth(2)];
  const [before, withWoman, passedOn] = [nth(3), nth(4), nth(5)];
  await withSql(async (sql) => {
    await sql`update public.students set gender = 'female' where guardian_id = ${guardianId}`;
    await sql`update public.students set teacher_id = ${manId} where id in (${inFile}, ${passedOn})`;
  });
  const past = { from: addDays(SUNDAY, -56), to: addDays(SUNDAY, -14) };
  await seedRule({ teacherId: manId, studentId: inRule, from: FAR, to: null });
  await seedRule({ teacherId: manId, studentId: before, ...past });
  await seedRule({ teacherId: womanId, studentId: withWoman, from: FAR, to: null });
  await seedRule({ teacherId: womanId, studentId: passedOn, from: FAR, to: null });
  const startsAt = riyadh(addDays(SUNDAY, 1), '10:00');
  const lessonId = await seedLesson({
    teacherId: manId,
    studentId: inLesson,
    startsAt,
    minutes: 30,
  });
  const ids = {
    inFile,
    inRule,
    inLesson,
    before,
    withWoman,
    passedOn,
    lessonId,
    lessonAt: startsAt,
  };
  return { guardianId, man: { ...man, id: manId }, womanId, ...ids };
}

export async function dropGirls({ guardianId, man, womanId }: GirlsWorld): Promise<void> {
  await dropTeacher(man.id);
  await dropTeacher(womanId);
  await withSql(async (sql) => {
    await sql`delete from public.messages where guardian_id = ${guardianId}`;
    await sql`delete from public.students where guardian_id = ${guardianId}`;
    await sql`delete from public.guardians where id = ${guardianId}`;
  });
}

/** POST /booking: a free trial of half an hour with the man, next Sunday at `time` in Riyadh. */
export function trialWithMan({ man }: GirlsWorld, { studentId, time }: Trial): object {
  return {
    teacherId: man.id,
    byday: [0],
    startTimeLocal: time,
    tz: TZ,
    durationMin: 30,
    startsOn: SUNDAY,
    startsAt: riyadh(SUNDAY, time).toISOString(),
    kind: 'trial',
    package: 'trial',
    studentIds: [studentId],
    clientRequestId: randomUUID(),
  };
}

/** The rows of the man and the messages of the family, as many as there are now. */
export async function written({ guardianId, man }: GirlsWorld): Promise<Written | undefined> {
  const [row] = await withSql(
    (sql) => sql<Written[]>`select
      (select count(*)::int from public.schedule_rules where teacher_id = ${man.id}) as rules,
      (select count(*)::int from public.lessons where teacher_id = ${man.id}) as lessons,
      (select count(*)::int from public.students where teacher_id = ${man.id}) as files,
      (select count(*)::int from public.messages where guardian_id = ${guardianId}) as messages`,
  );
  return row;
}
