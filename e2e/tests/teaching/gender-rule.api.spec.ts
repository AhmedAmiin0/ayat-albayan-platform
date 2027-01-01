import { GENDER_RULE_REFUSED } from '@ab/settings';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { restoreSettings, snapshotSettings } from '../../support/platform/settings';
import { tokenOf } from '../../support/sales/assistant-api';
import {
  coded,
  dropGirls,
  ruleApi,
  seedGirls,
  trialWithMan,
  written,
  type GirlsWorld,
} from '../../support/teaching/gender-rule';

// R-OPEN-01, R-OPEN-02 and R-OPEN-03 against the real API and database: a booking makes no new pair
// of a man and a girl, the girls whom a man teaches today are counted, listed and go on with him,
// and the setting turned off is the way back. The rule is off until this spec turns it on.

const KEYS = ['gender_rule'];
const REFUSED = [409, GENDER_RULE_REFUSED];

test.describe.serial('who teaches the girls (real API + database)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let admin = '';
  let rows: Awaited<ReturnType<typeof snapshotSettings>> = [];
  let others = 0;
  let girls: GirlsWorld;

  const api = (request: APIRequestContext) => ruleApi(request, admin);

  test.beforeAll(async ({ request }) => {
    rows = await snapshotSettings(KEYS);
    admin = await tokenOf(USERS.admin.email, USERS.admin.password);
    others = (await api(request).rule()).body.girls_with_man ?? 0;
    girls = await seedGirls();
  });
  test.afterAll(async () => {
    await restoreSettings({ keys: KEYS, rows });
    await dropGirls(girls);
  });

  test('nobody chose: no number, no shorter list, and a man for a girl passes the check', async ({
    request,
  }) => {
    expect((await api(request).rule()).body).toMatchObject({ on: false, changed: null });
    expect((await api(request).waiting()).body.girls_with_man).toBeNull();
    const studentId = girls.withWoman;
    const list = await api(request).teachersOf(studentId);
    expect(list.body.map((teacher) => teacher.id)).toContain(girls.man.id);
    const check = await api(request).check(trialWithMan(girls, { studentId, time: '19:00' }));
    expect(check.status, JSON.stringify(check.body)).toBeLessThan(300);
    const on = await api(request).save({ on: true, seen: false });
    expect([on.status, on.body.on]).toEqual([200, true]);
  });

  test('a man in her file, in a rule or in a lesson ahead: she is counted and listed', async ({
    request,
  }) => {
    const { body: view } = await api(request).rule();
    expect(view).toMatchObject({ on: true, may_change: true, girls_with_man: others + 3 });
    const { body: page } = await api(request).waiting();
    expect([page.total, page.girls_with_man]).toEqual([others + 3, others + 3]);
    const men = new Map(page.items.map((girl) => [girl.id, girl.man_name]));
    const { name } = girls.man;
    const { inFile, inRule, inLesson, before, withWoman, passedOn } = girls;
    expect([inFile, inRule, inLesson].map((id) => men.get(id))).toEqual([name, name, name]);
    const without = [before, withWoman, passedOn].map((id) => men.has(id));
    expect(without).toEqual([false, false, false]);
  });

  test('a girl who is new to the man is refused, and nothing is written', async ({ request }) => {
    const { withWoman, before } = girls;
    const rowsBefore = await written(girls);
    const taught = await api(request).book(
      trialWithMan(girls, { studentId: withWoman, time: '19:00' }),
    );
    expect(coded(taught)).toEqual(REFUSED);
    const left = await api(request).book(trialWithMan(girls, { studentId: before, time: '19:00' }));
    expect(coded(left)).toEqual(REFUSED);
    expect(await written(girls)).toEqual(rowsBefore);
  });

  test('her man goes on with her by a running rule alone, and by a lesson ahead alone', async ({
    request,
  }) => {
    const { inRule, inLesson } = girls;
    const rowsBefore = await written(girls);
    const byRule = await api(request).book(
      trialWithMan(girls, { studentId: inRule, time: '17:00' }),
    );
    expect(byRule.status, JSON.stringify(byRule.body)).toBe(201);
    const byLesson = await api(request).book(
      trialWithMan(girls, { studentId: inLesson, time: '18:00' }),
    );
    expect(byLesson.status, JSON.stringify(byLesson.body)).toBe(201);
    const { rules = 0, lessons = 0 } = rowsBefore ?? {};
    expect(await written(girls)).toMatchObject({ rules: rules + 2, lessons: lessons + 2 });
  });

  test('her lesson with him moves to another time: the teacher stays, so nothing is asked', async ({
    request,
  }) => {
    const { lessonId, lessonAt } = girls;
    const later = (hours: number) => new Date(lessonAt.getTime() + hours * 3_600_000).toISOString();
    const override = { reason: 'e2e' };
    const time = { expectedStartsAt: later(0), startsAt: later(1), durationMin: 30, override };
    const edited = await api(request).patch(`/lessons/${lessonId}/time`, time);
    expect(edited.status, JSON.stringify(edited.body)).toBe(200);
    const move = { scope: 'one', startsAt: later(2), override };
    const moved = await api(request).post(`/lessons/${lessonId}/reschedule`, move);
    expect(moved.status, JSON.stringify(moved.body)).toBeLessThan(300);
  });

  test('a woman who teaches a girl does not become a man', async ({ request }) => {
    const res = await api(request).patch(`/teachers/${girls.womanId}`, { gender: 'male' });
    expect(coded(res)).toEqual(REFUSED);
    const kept = await withSql(
      (sql) => sql`select gender from public.teachers where id = ${girls.womanId}`,
    );
    expect(kept).toMatchObject([{ gender: 'female' }]);
  });

  test('the way back: off saves the refused booking, on refuses the next one', async ({
    request,
  }) => {
    const { withWoman, before } = girls;
    const same = trialWithMan(girls, { studentId: withWoman, time: '19:00' });
    expect(coded(await api(request).book(same))).toEqual(REFUSED);
    const once = await api(request).save({ on: false, seen: true });
    expect(coded(once)).toEqual([428, 'confirmation_required']);
    expect((await api(request).rule()).body.on).toBe(true);

    const off = await api(request).save({ on: false, seen: true, confirmed: true });
    expect([off.status, off.body.on]).toEqual([200, false]);
    expect((await api(request).waiting()).body.girls_with_man).toBeNull();
    const saved = await api(request).book(same);
    expect(saved.status, JSON.stringify(saved.body)).toBe(201);
    expect(saved.body.student_ids).toEqual([withWoman]);

    const on = await api(request).save({ on: true, seen: false });
    expect([on.status, on.body.on, on.body.girls_with_man]).toEqual([200, true, others + 4]);
    const next = await api(request).book(trialWithMan(girls, { studentId: before, time: '20:00' }));
    expect(coded(next)).toEqual(REFUSED);
    const last = await api(request).save({ on: false, seen: true, confirmed: true });
    expect([last.status, last.body.on]).toEqual([200, false]);
  });
});
