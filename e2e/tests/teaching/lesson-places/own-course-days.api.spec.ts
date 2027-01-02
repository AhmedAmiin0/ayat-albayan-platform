import { courseChangeCheckResultSchema } from '@ab/shared';
import { expect, test } from '@playwright/test';
import type { Tx } from '../../../support/core/rls';
import { addDays, riyadh, seedFamily, withSql } from '../../../support/core/schedule';
import { USERS } from '../../../support/core/users';
import { apiAs, tokenOf } from '../../../support/teaching/lesson-flow';
import {
  lessonRow,
  moment,
  packageRow,
  ruleRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';
import { riyadhDay } from '../../../support/teaching/schedule-extra';

// R-SCH-13 against the real api and database: new days for a full own course of a student who has
// lessons of the same package on another student's course.

const TAG = String(Date.now()).slice(-6);

interface Weekly {
  /** Whose package the rule carries; everybody else on the lessons is a guest. */
  owner: string;
  guests?: string[];
  days: readonly number[];
}

/** A package of 8 with its weekly rule and lessons, `days` from now; the package. */
async function weekly(tx: Tx, { owner, guests = [], days }: Weekly): Promise<string> {
  const [teacher, sub] = [
    await teacherRow(tx),
    await packageRow(tx, { child: owner, startsIn: -30, total: 8 }),
  ];
  const weeklyAt = await moment(tx, `${String(days[0])} days`);
  const rule = await ruleRow(tx, { teacher, package: '8', weeklyAt });
  await tx`update public.schedule_rules set subscription_id = ${sub} where id = ${rule}`;
  await tx`insert into public.schedule_rule_students (rule_id, student_id)
    values (${rule}, ${owner})`;
  for (const day of days) {
    const at = await moment(tx, `${String(day)} days`);
    const status = day < 0 ? 'completed' : 'scheduled';
    await lessonRow(tx, { teacher, rule, at, status, children: [owner, ...guests] });
  }
  return sub;
}

test('a full own course gives up what the shared lessons took', async ({ request }) => {
  test.skip(test.info().project.name !== 'desktop', 'API only: one run');
  const first = await seedFamily(`أم أولى ${TAG}`, [`أولى ${TAG}`]);
  const second = await seedFamily(`أم ثانية ${TAG}`, [`ثانية ${TAG}`]);
  const [owner = '', added = ''] = [first.studentIds[0], second.studentIds[0]];
  const own = await withSql((sql) =>
    sql.begin(async (tx) => {
      await weekly(tx, { owner, guests: [added], days: [-4, 3, 10] });
      const weeks = Array.from({ length: 8 }, (_, week) => 2 + 7 * week);
      return weekly(tx, { owner: added, days: weeks });
    }),
  );

  const startsOn = addDays(riyadhDay(new Date()), 1);
  const admin = apiAs(request, await tokenOf(USERS.admin.email, USERS.admin.password));
  const answer = await admin('post', '/booking/course/change/check', {
    ...{ subscriptionId: own, startsOn, byday: [new Date(`${startsOn}T00:00:00Z`).getUTCDay()] },
    ...{ startTimeLocal: '18:00', startsAt: riyadh(startsOn, '18:00').toISOString() },
  });
  expect(answer.status(), await answer.text()).toBe(200);
  // 8, minus one held and two ahead on the other course; its own eight all move.
  expect(courseChangeCheckResultSchema.parse(await answer.json()).remaining).toBe(5);
});
