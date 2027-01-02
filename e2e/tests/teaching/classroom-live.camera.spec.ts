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
  fillsCentred,
  holdUpright,
  pictureOf,
  seenOf,
} from '../../support/teaching/upright-camera';

// A phone held upright in the live room, against a real LiveKit: see classroom-live.spec.ts. Only a
// browser lays a picture out, so these checks cannot be unit tests.

const C = ar.classroom;
const PHONE = { viewport: { width: 360, height: 680 }, isMobile: true, hasTouch: true };

test.use({ launchOptions: { args: MEDIA_FLAGS } });
test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');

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
