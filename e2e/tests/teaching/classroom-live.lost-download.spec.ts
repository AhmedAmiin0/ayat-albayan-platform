import { ar, expect, test } from '../../support/core/fixtures';
import {
  expectConnected,
  LIVE,
  MEDIA_FLAGS,
  newMeeting,
  roomPage,
  shot,
} from '../../support/teaching/classroom-live';

// The call SDK is a file of its own, fetched as a room opens (docs/51 §2): here it does not arrive.

const C = ar.classroom;
const SDK = '**/assets/livekit-room-*.js';

test.use({ launchOptions: { args: MEDIA_FLAGS } });
test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');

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
  await name.fill('سهيلة');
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
  await expect(name).toHaveValue('سهيلة');
  await guest.getByRole('button', { name: C.guest.join }).click();
  await expectConnected(guest, 2);
  await expectConnected(admin, 2);
  await admin.context().close();
  await guest.context().close();
});
