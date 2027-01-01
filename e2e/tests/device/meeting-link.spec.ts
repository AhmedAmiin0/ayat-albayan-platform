import { expect, test } from '../../support/core/fixtures';
import {
  flows,
  grantRoom,
  hostInMeeting,
  invitedMeeting,
  openLink,
  PACKAGE,
  saveLogs,
  seedDeviceFamily,
  stop,
} from '../../support/device';
import { expectConnected, MEDIA_FLAGS } from '../../support/teaching/classroom-live';

// A tapped meeting invitation (docs/81 §6) opens that meeting in the family app. The admin waits in
// the meeting's web room, so two people there prove the phone is in the meeting its link names.

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('a tapped meeting invitation', () => {
  test.skip(process.env.DEVICE_APP !== 'family', 'android-device.yml only (DEVICE_APP=family)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('opens its meeting, app closed or in the background; a wrong token does not', async ({
    browser,
    request,
  }) => {
    test.setTimeout(25 * 60_000);
    const family = await seedDeviceFamily(true);
    const invited = (title: string) =>
      invitedMeeting(request, { title, studentId: family.first.id });
    const closed = await invited('اجتماع أول');
    const background = await invited('اجتماع ثان');
    const failed = flows([
      ['family/sign-in', { CODE: family.first.code, PASSWORD: family.password }],
      () => grantRoom(PACKAGE.family),
      () => stop('family'),
      () => openLink('family', closed.link),
      ['family/meeting-room', { SHOT: 'link-app-closed' }],
    ]);
    const first = await hostInMeeting(browser, closed.id);
    await expectConnected(first, 2);
    failed.push(
      ...flows([
        ['family/to-background', {}],
        () => openLink('family', background.link),
        ['family/meeting-room', { SHOT: 'link-app-in-background' }],
      ]),
    );
    const second = await hostInMeeting(browser, background.id);
    await expectConnected(second, 2);
    failed.push(
      ...flows([
        () => stop('family'),
        () => openLink('family', closed.brokenLink),
        ['family/invalid-link', {}],
      ]),
    );
    saveLogs('meeting-link');
    expect(failed).toEqual([]);
    await first.context().close();
    await second.context().close();
  });
});
