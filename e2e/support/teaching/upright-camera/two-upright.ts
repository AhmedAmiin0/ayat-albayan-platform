import type { Browser, Locator, Page } from '@playwright/test';
import { ar, expect } from '../../core/fixtures';
import { expectConnected, newMeeting, roomPage } from '../classroom-live';
import { fillsCentred, seenOf } from './seen.ts';
import { holdUpright, pictureOf } from './upright-camera.ts';

// Two people with upright cameras in the real room, and their pictures on the page.

const YOU = `(${ar.classroom.you})`;
const PHONE = {
  viewport: { width: 360, height: 680 },
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0 Mobile Safari/537.36',
};

/** The admin on a laptop and the teacher on a phone, both held upright, in one meeting. */
export async function twoUpright(browser: Browser): Promise<{ admin: Page; phone: Page }> {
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

const tiles = (page: Page): Locator => page.locator('li[data-speaking]');
export const ownTile = (page: Page): Locator => tiles(page).filter({ hasText: YOU }).first();
export const otherTile = (page: Page): Locator => tiles(page).filter({ hasNotText: YOU }).first();

/** The picture fills its tile from its middle, and nothing lies over the face. */
export async function expectFace(tile: Locator): Promise<void> {
  const picture = await pictureOf(tile);
  expect(fillsCentred(picture), JSON.stringify(picture)).toBe(true);
  expect(seenOf(picture).face).toBeGreaterThan(0.95);
}

/** A finger on the face, where no sign is drawn. */
export async function tapMiddle(page: Page, tile: Locator): Promise<void> {
  const box = await tile.boundingBox();
  if (!box) throw new Error('no tile');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
