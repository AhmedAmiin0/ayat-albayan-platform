import type { Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { USERS } from '../../support/core/users';
import { call, TAG, tokenOf } from '../../support/sales/assistant-api';
import {
  expectConnected,
  LIVE,
  MEDIA_FLAGS,
  roomPage,
  shot,
} from '../../support/teaching/classroom-live';
import {
  dropLeaveScene,
  type LeaveScene,
  seedLeaveScene,
  setLeavePart,
} from '../../support/teaching/leave-lessons';
import { closeAll, guestLink, openStudent } from '../../support/teaching/mushaf-room';
import { standInApi } from '../../support/teaching/stand-in-api';
import { giveLogin, openNow } from '../../support/teaching/stand-in-room';

// A stand-in in the academy's own classroom against a real LiveKit (docs/83-hr.md §5.7): she leads
// the room, the link the family already has leads there, and the teacher who is away stays out.

const C = ar.classroom;
const M = C.mute;

test.use({ launchOptions: { args: MEDIA_FLAGS } });
test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');

test.describe('the room of a lesson with a stand-in', () => {
  let scene: LeaveScene;
  test.beforeEach(async () => {
    scene = await seedLeaveScene();
    await setLeavePart(true);
  });
  test.afterEach(() => dropLeaveScene(scene));

  async function signIn(page: Page, login: { email: string; password: string }) {
    await page.goto('/login');
    await page.getByLabel(ar.auth.email).fill(login.email);
    await page.getByLabel(ar.auth.password).fill(login.password);
    await page.getByRole('button', { name: ar.auth.submit }).click();
    await page.waitForURL(/\/teacher/);
  }

  test('she leads it, the family’s old link opens it, the first teacher is refused', async ({
    browser,
    request,
  }) => {
    test.setTimeout(120_000);
    const login = await giveLogin(scene.standIn, TAG);
    const link = await guestLink(scene.covered.id);
    const admin = standInApi(request, await tokenOf(USERS.admin.email, USERS.admin.password));
    const startsAt = scene.covered.startsAt.toISOString();
    const body = {
      scope: 'one',
      startsAt,
      expectedStartsAt: startsAt,
      teacherId: scene.standIn.id,
    };
    const given = await admin.give(scene.covered.id, body);
    expect(given.status, JSON.stringify(given.body)).toBeLessThan(300);
    const lessonId = await openNow(scene.covered.id);

    const standIn = await roomPage(browser, null);
    await signIn(standIn, login);
    await standIn.goto(`/classroom/${lessonId}`);
    const student = await openStudent(browser, { link, name: scene.covered.student });
    await expectConnected(standIn, 2);
    await expectConnected(student, 2);
    const micOf = M.micOf.replace('{name}', scene.covered.student);
    await standIn.getByRole('button', { name: micOf }).click();
    await expect(student.getByText(M.byStaff)).toBeVisible({ timeout: 15_000 });
    await shot(standIn, 'stand-in-leads');

    const token = await tokenOf(USERS.teacher.email, USERS.teacher.password);
    const enter = async (id: string) => {
      const path = `/lessons/${id}/room/join`;
      return (await call(request, { token, method: 'POST', path })).status;
    };
    expect([await enter(lessonId), await enter(scene.covered.id)]).toEqual([403, 410]);
    await closeAll([standIn, student]);
  });
});
