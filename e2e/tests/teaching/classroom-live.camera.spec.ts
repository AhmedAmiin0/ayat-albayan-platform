import type { Locator, Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import {
  BOARD,
  expectConnected,
  LIVE,
  MEDIA_FLAGS,
  newMeeting,
  roomPage,
  shot,
} from '../../support/teaching/classroom-live';
import {
  askedSides,
  cutCamera,
  fillsCentred,
  goAway,
  holdCamera,
  holdUpright,
  pictureOf,
  seenOf,
} from '../../support/teaching/upright-camera';

// A phone held upright in the live room, against a real LiveKit: see classroom-live.spec.ts. Only a
// browser lays a picture out, so these checks cannot be unit tests.

const C = ar.classroom;
const SWITCH = ar.mobileRoom.controls.switchCamera;
const PHONE = {
  viewport: { width: 360, height: 680 },
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0 Mobile Safari/537.36',
};
/** The room closes a left phone's camera after 4 s. */
const AWAY_MS = 5000;

test.use({ launchOptions: { args: MEDIA_FLAGS } });
test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');

const button = (page: Page, name: string): Locator =>
  page.getByRole('button', { name, exact: true });
const ownTile = (page: Page): Locator =>
  page.getByRole('listitem', { name: new RegExp(`\\(${C.you}\\)$`) }).first();
const otherTile = (page: Page): Locator =>
  page
    .locator('li[data-speaking]')
    .filter({ hasNotText: `(${C.you})` })
    .first();

/** The admin on a laptop and the teacher on a phone, both held upright, in one meeting. */
async function twoUpright(browser: Parameters<typeof roomPage>[0]) {
  const admin = await roomPage(browser, 'admin');
  await holdUpright(admin);
  const link = await newMeeting(admin, `كاميرا ${Date.now() % 1e5}`);
  const phone = await roomPage(browser, 'teacher', PHONE);
  await holdUpright(phone);
  await phone.goto(link);
  await phone.waitForURL(/\/meeting\//);
  await expectConnected(phone, 2);
  return { admin, phone };
}

async function expectFace(tile: Locator): Promise<void> {
  const picture = await pictureOf(tile);
  expect(fillsCentred(picture), JSON.stringify(picture)).toBe(true);
  expect(seenOf(picture).face).toBeGreaterThan(0.95);
}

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
  await shot(phone, 'camera-strip');
  await admin.context().close();
  await phone.context().close();
});

test('phone: the camera turns to the back and stays there; only the front one is mirrored', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const { admin, phone } = await twoUpright(browser);
  expect((await pictureOf(ownTile(phone))).mirrored).toBe(true);
  await button(phone, SWITCH).click();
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
