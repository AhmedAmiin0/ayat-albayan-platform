import { expect, test } from '@playwright/test';
import { setSetting } from '../../support/core/messages';
import { ar } from '../../support/core/fixtures';
import { USERS } from '../../support/core/users';
import { dropTeacher, insertTeacher } from '../../support/people/admin-extra';
import { bellRung } from '../../support/people/hr-reads';
import { restoreSettings, snapshotSettings } from '../../support/platform/settings';
import { TAG, tokenOf } from '../../support/sales/assistant-api';
import {
  addLeave,
  dropLeaveScene,
  type LeaveScene,
  seedLeaveScene,
  setLeavePart,
} from '../../support/teaching/leave-lessons';
import {
  groupAtFive,
  letItPass,
  standInApi,
  studentOf,
  writeGroupLesson,
} from '../../support/teaching/stand-in-api';

// The reads behind a leave and a stand-in through the real API and database, with the part on
// (R-HR-02, docs/83-hr.md §5). Everybody here is invented.

const RULE = ['gender_rule'];

test.describe('the reads of a stand-in (real API + database)', () => {
  test.skip(({ isMobile }) => isMobile, 'API only: one run');
  let admin = '';
  let scene: LeaveScene;
  let man = '';
  let cleanUp = async (): Promise<void> => undefined;
  let rows: Awaited<ReturnType<typeof snapshotSettings>> = [];

  test.beforeEach(async () => {
    admin = await tokenOf(USERS.admin.email, USERS.admin.password);
    rows = await snapshotSettings(RULE);
    scene = await seedLeaveScene();
    man = await insertTeacher({ name: `معلم تجربة ${TAG}`, gender: 'male' });
    cleanUp = async () => {
      await restoreSettings({ keys: RULE, rows });
      await dropTeacher(man);
      await dropLeaveScene(scene);
    };
    await setLeavePart(true);
  });
  // Runs after a skipped test too, which has seeded nothing.
  test.afterEach(() => cleanUp());

  const give = (teacherId: string, timeOffId?: string) => ({
    scope: 'one',
    startsAt: scene.covered.startsAt.toISOString(),
    ...{ expectedStartsAt: scene.covered.startsAt.toISOString(), teacherId, timeOffId },
  });

  test('the days, the list of leaves and its lessons name the same two', async ({ request }) => {
    const api = standInApi(request, admin);
    const both = [scene.covered.id, scene.kept.id];
    const touched = await api.touched(scene);
    expect(touched.lessons.map(({ id }) => id)).toEqual(both);
    expect([touched.later, touched.stand_ins]).toEqual([0, 0]);
    const timeOffId = await addLeave(scene);
    const { leaves } = await api.leaves();
    const leave = leaves.find((row) => row.time_off_id === timeOffId);
    expect(leave).toMatchObject({ left: 2, teacher: { id: scene.teacherId } });
    const cover = await api.rows(timeOffId);
    expect(cover.rows.map(({ lesson }) => lesson.id)).toEqual(both);
    expect(cover.rows[0]?.proposed).toMatchObject({ has_login: false });

    const given = await api.give(scene.covered.id, give(scene.standIn.id, timeOffId));
    expect(given.status, JSON.stringify(given.body)).toBeLessThan(300);
    expect((await api.rows(timeOffId)).left).toBe(1);
    expect((await api.touched(scene)).stand_ins).toBe(1);
  });

  test('days off a teacher enters ring for the office', async ({ request }) => {
    const token = await tokenOf(USERS.teacher.email, USERS.teacher.password);
    const rung = await bellRung('leave_lessons');
    await standInApi(request, token).away(scene);
    await expect.poll(() => bellRung('leave_lessons')).toBe(rung + 1);
  });

  test('a group holds its hour until its lessons are written', async ({ request }) => {
    const api = standInApi(request, admin);
    expect(await api.standIns(scene.kept.id)).toContain(scene.standIn.id);
    const rule = await groupAtFive(scene);
    expect(await api.standIns(scene.kept.id)).not.toContain(scene.standIn.id);
    await writeGroupLesson(scene, rule);
    expect(await api.standIns(scene.kept.id)).toContain(scene.standIn.id);
  });

  test('the calendar, the attendance and the export say who stood in', async ({ request }) => {
    const api = standInApi(request, admin);
    const student = await studentOf(scene.covered.id);
    await api.give(scene.covered.id, give(scene.standIn.id));
    const held = (await api.lessons(scene)).find(({ teacher }) => teacher.id === scene.standIn.id);
    expect(held?.regular_teacher).toMatchObject({ id: scene.teacherId });
    await letItPass(scene.covered.id);
    const { items } = await api.attendance(student);
    expect(items.map((row) => row.given_to_stand_in ?? false).sort()).toEqual([false, true]);
    const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
    const DAY = 86_400_000;
    const csv = await api.lessonsCsv({ from: day(Date.now() - DAY), to: day(Date.now() + DAY) });
    const lines = csv.split('\n').filter((line) => line.includes(scene.covered.student));
    expect(lines).toHaveLength(2);
    expect(lines.filter((line) => line.includes(ar.lessons.givenAway.full))).toHaveLength(1);
  });

  test('only women teach girls: a man is neither offered nor accepted', async ({ request }) => {
    const api = standInApi(request, admin);
    const student = await studentOf(scene.covered.id);
    expect(await api.named(student)).toContain(man);
    await setSetting('gender_rule', true);
    await expect.poll(() => api.named(student)).not.toContain(man);
    expect(await api.standIns(scene.covered.id)).not.toContain(man);
    const refused = await api.give(scene.covered.id, give(man));
    expect([refused.status, refused.body.code]).toEqual([409, 'gender_rule']);
    await setLeavePart(false);
    await expect
      .poll(async () => (await api.give(scene.covered.id, give(man))).body.code)
      .toBe('gender_rule');
    await setLeavePart(true);
    const woman = await api.give(scene.covered.id, give(scene.standIn.id));
    expect(woman.status, JSON.stringify(woman.body)).toBeLessThan(300);
  });
});
