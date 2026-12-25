import type { BookingResult } from '@ab/schedule';
import { GENDER_RULE_REFUSED, type GenderRuleSave, type GenderRuleView } from '@ab/settings';
import type { StudentListPageView } from '@ab/shared';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { restoreSettings, snapshotSettings } from '../../support/platform/settings';
import { call, tokenOf, type Reply } from '../../support/sales/assistant-api';
import {
  dropGirls,
  seedGirls,
  trialWithMan,
  written,
  type GirlsWorld,
} from '../../support/teaching/gender-rule';

// R-OPEN-01, R-OPEN-02 and R-OPEN-03 against the real API and database: a booking makes no new pair
// of a man and a girl, the girls whom a man teaches today are counted, listed and go on with him,
// and the setting turned off is the way back.

const KEYS = ['gender_rule'];
const RULE = '/settings/gender-rule';
const REFUSED = [409, GENDER_RULE_REFUSED];

type Answer<T> = Reply<T & { code?: string }>;
const coded = ({ status, body }: Answer<object>) => [status, body.code];

test.describe.serial('who teaches the girls (real API + database)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let admin = '';
  let rows: Awaited<ReturnType<typeof snapshotSettings>> = [];
  let others = 0;
  let girls: GirlsWorld;

  const rule = (request: APIRequestContext): Promise<Answer<GenderRuleView>> =>
    call(request, { token: admin, method: 'GET', path: RULE });
  const save = (
    request: APIRequestContext,
    body: Partial<GenderRuleSave>,
  ): Promise<Answer<GenderRuleView>> =>
    call(request, { token: admin, method: 'PUT', path: RULE, body });
  const waiting = (request: APIRequestContext): Promise<Answer<StudentListPageView>> =>
    call(request, { token: admin, method: 'GET', path: '/students?woman=needed&pageSize=100' });
  const book = (request: APIRequestContext, body: object): Promise<Answer<BookingResult>> =>
    call(request, { token: admin, method: 'POST', path: '/booking', body });

  test.beforeAll(async ({ request }) => {
    rows = await snapshotSettings(KEYS);
    admin = await tokenOf(USERS.admin.email, USERS.admin.password);
    others = (await rule(request)).body.girls_with_man;
    girls = await seedGirls();
  });
  test.afterAll(async () => {
    await restoreSettings({ keys: KEYS, rows });
    await dropGirls(girls);
  });

  test('a man in her file, in a rule or in a lesson ahead: she is counted and listed', async ({
    request,
  }) => {
    const { body: view } = await rule(request);
    expect(view).toMatchObject({ on: true, may_change: true, girls_with_man: others + 3 });
    const { body: page } = await waiting(request);
    expect([page.total, page.girls_with_man]).toEqual([others + 3, others + 3]);
    const men = new Map(page.items.map((girl) => [girl.id, girl.man_name]));
    const { name } = girls.man;
    const { inFile, inRule, inLesson, before, withWoman } = girls;
    expect([inFile, inRule, inLesson].map((id) => men.get(id))).toEqual([name, name, name]);
    expect([before, withWoman].map((id) => men.has(id))).toEqual([false, false]);
  });

  test('a girl who is new to the man is refused, and nothing is written', async ({ request }) => {
    const { withWoman, before } = girls;
    const rowsBefore = await written(girls);
    const taught = await book(
      request,
      trialWithMan(girls, { studentId: withWoman, time: '19:00' }),
    );
    expect(coded(taught)).toEqual(REFUSED);
    const left = await book(request, trialWithMan(girls, { studentId: before, time: '19:00' }));
    expect(coded(left)).toEqual(REFUSED);
    expect(await written(girls)).toEqual(rowsBefore);
  });

  test('her man goes on with her by a running rule alone, and by a lesson ahead alone', async ({
    request,
  }) => {
    const { inRule, inLesson } = girls;
    const rowsBefore = await written(girls);
    const byRule = await book(request, trialWithMan(girls, { studentId: inRule, time: '17:00' }));
    expect(byRule.status, JSON.stringify(byRule.body)).toBe(201);
    const byLesson = await book(
      request,
      trialWithMan(girls, { studentId: inLesson, time: '18:00' }),
    );
    expect(byLesson.status, JSON.stringify(byLesson.body)).toBe(201);
    const { rules = 0, lessons = 0 } = rowsBefore ?? {};
    expect(await written(girls)).toMatchObject({ rules: rules + 2, lessons: lessons + 2 });
  });

  test('a woman who teaches a girl does not become a man', async ({ request }) => {
    const path = `/teachers/${girls.womanId}`;
    const body = { gender: 'male' };
    const res: Answer<object> = await call(request, { token: admin, method: 'PATCH', path, body });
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
    expect(coded(await book(request, same))).toEqual(REFUSED);
    const once = await save(request, { on: false, seen: true });
    expect(coded(once)).toEqual([428, 'confirmation_required']);
    expect((await rule(request)).body.on).toBe(true);

    const off = await save(request, { on: false, seen: true, confirmed: true });
    expect([off.status, off.body.on]).toEqual([200, false]);
    expect((await waiting(request)).body.girls_with_man).toBeNull();
    const saved = await book(request, same);
    expect(saved.status, JSON.stringify(saved.body)).toBe(201);
    expect(saved.body.student_ids).toEqual([withWoman]);

    const on = await save(request, { on: true, seen: false });
    expect([on.status, on.body.on, on.body.girls_with_man]).toEqual([200, true, others + 4]);
    const next = await book(request, trialWithMan(girls, { studentId: before, time: '20:00' }));
    expect(coded(next)).toEqual(REFUSED);
  });
});
