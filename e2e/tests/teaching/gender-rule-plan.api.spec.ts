import { GENDER_RULE_REFUSED } from '@ab/settings';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { USERS } from '../../support/core/users';
import { restoreSettings, snapshotSettings } from '../../support/platform/settings';
import { tokenOf } from '../../support/sales/assistant-api';
import {
  coded,
  courseWith,
  dropPlans,
  ruleApi,
  savePlan,
  seedPlans,
  type PlansWorld,
} from '../../support/teaching/gender-rule';

// R-OPEN-01 and R-OPEN-02 against the real API and database while the rule is on: whom the list to
// book from holds for a girl, for the office and for the assistant, and that the man of a plan she
// paid for is in it and can be booked on other days, while the man of an unpaid one is not.

const KEYS = ['gender_rule'];
const OTHER_DAYS = { byday: [1, 3], time: '18:00' } as const;

test.describe.serial('the list to book a girl from (real API + database)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let admin = '';
  let rows: Awaited<ReturnType<typeof snapshotSettings>> = [];
  let world: PlansWorld;

  const office = (request: APIRequestContext) => ruleApi(request, admin);
  const sales = (request: APIRequestContext) => ruleApi(request, world.assistant.token);

  /** Whether the man and the woman stand in the girl's list, which both routes must agree on. */
  const listed = async (request: APIRequestContext, studentId: string) => {
    const answers = [
      await office(request).toBook(studentId),
      await sales(request).salesToBook(studentId),
    ];
    const said = answers.map(({ status, body }) => {
      expect(status, JSON.stringify(body)).toBe(200);
      const has = (id: string) => body.some((teacher) => teacher.id === id);
      return { man: has(world.manId), woman: has(world.womanId) };
    });
    expect(said[1]).toEqual(said[0]);
    return said[0];
  };

  test.beforeAll(async ({ request }) => {
    rows = await snapshotSettings(KEYS);
    admin = await tokenOf(USERS.admin.email, USERS.admin.password);
    world = await seedPlans();
    const on = await office(request).save({ on: true, seen: false });
    expect([on.status, on.body.on]).toEqual([200, true]);
  });
  test.afterAll(async ({ request }) => {
    await office(request).save({ on: false, seen: true, confirmed: true });
    await restoreSettings({ keys: KEYS, rows });
    await dropPlans(world);
  });

  test('a girl with a woman: women only; with the man in her file: he is in it', async ({
    request,
  }) => {
    expect(await listed(request, world.withWoman)).toEqual({ man: false, woman: true });
    expect(await listed(request, world.inFile)).toEqual({ man: true, woman: true });
  });

  test('a paid plan without a course: he is in it, and other days with him are booked', async ({
    request,
  }) => {
    const { paid, manId } = world;
    expect(await listed(request, paid)).toEqual({ man: true, woman: true });
    const course = courseWith({ teacherId: manId, studentId: paid, ...OTHER_DAYS });
    const booked = await sales(request).salesBook(course);
    expect(booked.status, JSON.stringify(booked.body)).toBe(201);
    expect(await listed(request, paid)).toEqual({ man: true, woman: true });
  });

  test('for the package the office names he passes the check; it is booked with the woman', async ({
    request,
  }) => {
    const { paidToo, paidTooPackage, manId, womanId } = world;
    const course = courseWith({
      teacherId: manId,
      studentId: paidToo,
      ...OTHER_DAYS,
      time: '20:00',
    });
    const named = { ...course, subscriptionId: paidTooPackage };
    const check = await office(request).check(named);
    expect(check.status, JSON.stringify(check.body)).toBeLessThan(300);
    const hers = await office(request).book({ ...named, teacherId: womanId });
    expect(hers.status, JSON.stringify(hers.body)).toBe(201);
  });

  test('once the course is booked, its plan names nobody any more', async ({ request }) => {
    const { assistant, paidToo, paidTooPackage, manId } = world;
    const course = courseWith({ teacherId: manId, studentId: paidToo, ...OTHER_DAYS });
    await savePlan(paidTooPackage, { by: assistant.id, course });
    expect(await listed(request, paidToo)).toEqual({ man: false, woman: true });
  });

  test('the same plan never paid: he is not in it, and the booking is refused', async ({
    request,
  }) => {
    const { unpaid, manId } = world;
    expect(await listed(request, unpaid)).toEqual({ man: false, woman: true });
    const course = courseWith({
      teacherId: manId,
      studentId: unpaid,
      ...OTHER_DAYS,
      time: '20:00',
    });
    expect(coded(await sales(request).salesBook(course))).toEqual([409, GENDER_RULE_REFUSED]);
  });
});
