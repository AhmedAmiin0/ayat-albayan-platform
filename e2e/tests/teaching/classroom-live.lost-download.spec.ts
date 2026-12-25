import type { Page } from '@playwright/test';
import { ar, expect, test } from '../../support/core/fixtures';
import {
  expectConnected,
  LIVE,
  MEDIA_FLAGS,
  newMeeting,
  roomPage,
  shot,
  videoWidth,
} from '../../support/teaching/classroom-live';

// The call SDK is a file of its own, fetched as a room opens (docs/51 §2): here it does not arrive,
// or too late for the first try.

const C = ar.classroom;
const SDK = '**/assets/livekit-room-*.js';

test.use({ launchOptions: { args: MEDIA_FLAGS } });
test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');

const NAME = 'سهيلة';
const button = (page: Page, name: string) => page.getByRole('button', { name });

/** Lets the guest's SDK through only once `release` is called. */
async function holdSdk(guest: Page): Promise<() => void> {
  let release: () => void = () => undefined;
  const released = new Promise<void>((done) => {
    release = done;
  });
  await guest.route(SDK, async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

test('a guest whose call SDK did not load reloads the page and gets in, the name kept', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const admin = await roomPage(browser, 'admin');
  const link = await newMeeting(admin, `تحميل ${Date.now() % 1e5}`);

  const guest = await roomPage(browser, null);
  let refused = 0;
  await guest.route(SDK, (route) => {
    refused += 1;
    return route.abort();
  });
  await guest.goto(link);
  const name = guest.getByLabel(new RegExp(C.guest.name));
  await name.fill(NAME);
  await guest.getByRole('button', { name: C.guest.join }).click();
  await expect(guest.getByText(C.error.engine_load, { exact: true })).toBeVisible({
    timeout: 40_000,
  });
  await expect(guest.getByRole('button', { name: C.rejoin })).toHaveCount(0);
  expect(refused).toBeGreaterThan(0);
  await shot(guest, 'guest-sdk-not-loaded');

  await guest.unroute(SDK);
  const reloaded = guest.waitForEvent('load');
  await guest.getByRole('button', { name: C.reload }).click();
  await reloaded;
  await expect(name).toHaveValue(NAME);
  await guest.getByRole('button', { name: C.guest.join }).click();
  await expectConnected(guest, 2);
  await expectConnected(admin, 2);
  await admin.context().close();
  await guest.context().close();
});

test('a microphone closed during a slow download stays closed on the try that gets in', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const admin = await roomPage(browser, 'admin');
  const link = await newMeeting(admin, `بطء ${Date.now() % 1e5}`);

  const guest = await roomPage(browser, null);
  const release = await holdSdk(guest);
  await guest.goto(link, { waitUntil: 'domcontentloaded' });
  await guest.getByLabel(new RegExp(C.guest.name)).fill(NAME);
  const secondTry = guest.waitForRequest((sent) => (sent.postData() ?? '').includes('auto_retry'), {
    timeout: 40_000,
  });
  await button(guest, C.guest.join).click();
  await button(guest, C.micOn).click();
  await button(guest, C.micOff).click();
  await secondTry;
  release();

  await expectConnected(guest, 2);
  // The microphone starts before the camera, so by the camera's first picture it would be on.
  const tile = admin.getByRole('listitem', { name: NAME, exact: true });
  await expect.poll(() => videoWidth(tile), { timeout: 20_000 }).toBeGreaterThan(0);
  await expect(tile.getByText(C.muted)).toBeVisible();
  await expect(button(guest, C.camOff)).toBeVisible();
  await expect(button(guest, C.micOn)).toBeVisible();
  await shot(guest, 'guest-second-try-muted');
  await admin.context().close();
  await guest.context().close();
});
