import { randomUUID } from 'node:crypto';
import { addDays, nextWeekSaturday, riyadh, setAvailability, withSql } from '../../core/schedule';
import { dropTeacher, insertTeacher } from '../../people/admin-extra';
import { family, makeAssistant, TAG } from '../../sales/assistant-api';
import type { Course, PlansWorld } from './gender-rule.types';

const TZ = 'Asia/Riyadh';
const SUNDAY = addDays(nextWeekSaturday(), 1);
const WEEK = [0, 1, 2, 3, 4, 5, 6];

/** The body of a course of 8 lessons from the week after next Saturday on. */
export function courseWith({ teacherId, studentId, byday, time }: Course): object {
  const startsOn = addDays(SUNDAY, byday[0]);
  return {
    ...{ teacherId, byday, startTimeLocal: time, tz: TZ, durationMin: 45, startsOn },
    ...{ startsAt: riyadh(startsOn, time).toISOString(), kind: 'package', package: '8' },
    ...{ studentIds: [studentId], clientRequestId: randomUUID() },
  };
}

/** SQL, not the API: while the rule is on, a plan with the man could not be saved. */
export async function savePlan(
  subscriptionId: string,
  { by, course }: { by: string; course: object },
): Promise<void> {
  const request = JSON.stringify(course);
  await withSql(
    (sql) => sql`insert into public.subscription_course_drafts (subscription_id, request, saved_by)
      values (${subscriptionId}, ${request}::text::jsonb, ${by})
      on conflict (subscription_id) do update set request = excluded.request`,
  );
}

async function girlOf(assistantId: string, name: string, teacherId: string | null) {
  const { student } = await family(assistantId, name);
  await withSql(
    (sql) => sql`update public.students set gender = 'female', teacher_id = ${teacherId}
      where id = ${student}`,
  );
  return student;
}

/** Her package with a saved plan; no payment link of it was ever opened. */
async function packageOf(studentId: string, status: 'active' | 'unpaid'): Promise<string> {
  const [row] = await withSql(
    (sql) => sql<{ id: string }[]>`insert into public.subscriptions
      (student_id, duration, lessons_total, price, price_source, starts_on, package, status)
      values (${studentId}, 45, 8, 0, '{}'::jsonb, current_date, '8', ${status}) returning id`,
  );
  if (!row) throw new Error('package not written');
  return row.id;
}

export async function seedPlans(): Promise<PlansWorld> {
  const manId = await insertTeacher({ name: `معلم الخطة ${TAG}`, gender: 'male' });
  const womanId = await insertTeacher({ name: `معلمة الخطة ${TAG}` });
  for (const id of [manId, womanId])
    await setAvailability(
      id,
      WEEK.map((day) => [day, '08:00', '22:00']),
    );
  const assistant = await makeAssistant('girlsplan');
  const planned = async (name: string, status: 'active' | 'unpaid') => {
    const studentId = await girlOf(assistant.id, name, null);
    const subscriptionId = await packageOf(studentId, status);
    const course = courseWith({ teacherId: manId, studentId, byday: [0, 2], time: '17:00' });
    await savePlan(subscriptionId, { by: assistant.id, course });
    return { studentId, subscriptionId };
  };
  const [paid, paidToo] = [await planned('شهد', 'active'), await planned('ليان', 'active')];
  const unpaid = await planned('رهف', 'unpaid');
  return {
    ...{ assistant, manId, womanId },
    withWoman: await girlOf(assistant.id, 'غلا', womanId),
    inFile: await girlOf(assistant.id, 'وعد', manId),
    ...{ paid: paid.studentId, paidToo: paidToo.studentId, unpaid: unpaid.studentId },
    paidTooPackage: paidToo.subscriptionId,
  };
}

/** The families stay, as of the other assistants' specs: without the man they concern nobody. */
export async function dropPlans({ manId, womanId }: PlansWorld): Promise<void> {
  await dropTeacher(manId);
  await dropTeacher(womanId);
}
