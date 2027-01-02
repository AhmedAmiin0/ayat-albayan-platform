import type { Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import { barRows, BOARD, LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import {
  askedSides,
  cutCamera,
  expectFace,
  goAway,
  holdCamera,
  otherTile,
  ownTile,
  pictureOf,
  tapMiddle,
  twoUpright,
} from '../../support/teaching/upright-camera';

// A phone held upright in the live room, against a real LiveKit: see classroom-live.spec.ts. Only a
// browser lays a picture out, so these checks cannot be unit tests.

const C = ar.classroom;
const SWITCH = ar.mobileRoom.controls.switchCamera;
/** The room closes a left phone's camera after 4 s. */
const AWAY_MS = 5000;
/** A notice whose two lines of words stand beside its buttons; a second row takes 95 px. */
const ONE_ROW = 70;

test.use({ launchOptions: { args: MEDIA_FLAGS } });
test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('phone: an upright picture fills its tile from its middle, in the grid and in the strip', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const { admin, phone } = await twoUpright(browser);
  await expectFace(ownTile(phone));
  await expectFace(otherTile(phone));
  await shot(phone, 'camera-grid');

  await phone.getByRole('button', { name: BOARD.toggle, exact: true }).click();
  await expect(phone.getByRole('img', { name: BOARD.title })).toBeVisible();
  await expectFace(ownTile(phone));
  await expectFace(otherTile(phone));
  expect(await barRows(phone)).toBe(1);
  await shot(phone, 'camera-strip');

  await tapMiddle(phone, otherTile(phone));
  const back = button(phone, C.video.back);
  await back.click();
  await expect(back).toHaveCount(0);

  await phone.setViewportSize({ width: 768, height: 1024 });
  await expectFace(ownTile(phone));
  await expectFace(otherTile(phone));
  await admin.context().close();
  await phone.context().close();
});

test('phone: the camera turns to the back and stays there; only the front one is mirrored', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const { admin, phone } = await twoUpright(browser);
  expect((await pictureOf(ownTile(phone))).mirrored).toBe(true);
  await button(phone, BOARD.toggle).click();
  await ownTile(phone).getByRole('button', { name: SWITCH, exact: true }).click();
  await expect.poll(async () => (await pictureOf(ownTile(phone))).mirrored).toBe(false);
  await shot(phone, 'camera-turned');

  await button(phone, C.camOff).click();
  await expect(button(phone, SWITCH)).toHaveCount(0);
  await button(phone, C.camOn).click();
  await expect(button(phone, SWITCH)).toBeVisible();
  expect(await askedSides(phone)).toEqual(['user', 'environment', 'environment']);
  await expect(button(admin, SWITCH)).toHaveCount(0);
  await admin.context().close();
  await phone.context().close();
});

test('phone: back from another app that keeps the camera, the page says so and a press opens it', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const { admin, phone } = await twoUpright(browser);
  const uncaught: string[] = [];
  phone.on('pageerror', (e) => uncaught.push(e.message));
  await pictureOf(otherTile(admin));

  await goAway(phone, true);
  await phone.waitForTimeout(AWAY_MS);
  await expect(otherTile(admin).locator('video')).toHaveCount(0);
  await holdCamera(phone, 'NotReadableError');
  await goAway(phone, false);
  await expect(phone.getByText(C.error.cam_lost)).toBeVisible({ timeout: 15_000 });
  await expect(phone.getByText(C.mute.camByStaff)).toHaveCount(0);
  await expect(button(phone, C.camOn)).toBeVisible();
  await shot(phone, 'camera-still-held');

  await holdCamera(phone, null);
  await button(phone, C.retry).click();
  await expect(phone.getByText(C.error.cam_lost)).toHaveCount(0);
  await pictureOf(ownTile(phone));
  await pictureOf(otherTile(admin));
  expect(uncaught).toEqual([]);
  await admin.context().close();
  await phone.context().close();
});

test('a camera the system takes away stopped on this device, no teacher closed it', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const { admin, phone } = await twoUpright(browser);
  await pictureOf(ownTile(phone));
  await holdCamera(phone, 'NotReadableError');
  await cutCamera(phone);
  await expect(phone.getByText(C.error.cam_lost)).toBeVisible({ timeout: 15_000 });
  await expect(phone.getByText(C.mute.camByStaff)).toHaveCount(0);
  await expect(button(phone, C.camOn)).toBeVisible();
  await admin.context().close();
  await phone.context().close();
});

test('phone: a camera the staff closed is named in one row, and a press opens it', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const { admin, phone } = await twoUpright(browser);
  await pictureOf(ownTile(phone));
  await admin.getByRole('button', { name: C.mute.camOf.replace('{name}', '').trim() }).click();
  const notice = phone.getByRole('alert').filter({ hasText: C.mute.camByStaff });
  await expect(notice).toBeVisible({ timeout: 15_000 });
  expect((await notice.boundingBox())?.height).toBeLessThan(ONE_ROW);
  await shot(phone, 'camera-closed-by-staff');

  await notice.getByRole('button', { name: C.camOn, exact: true }).click();
  await expect(notice).toHaveCount(0);
  await pictureOf(ownTile(phone));
  await admin.context().close();
  await phone.context().close();
});
