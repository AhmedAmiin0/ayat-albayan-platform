import { expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { USERS } from '../../support/core/users';
import {
  flows,
  grantRoom,
  longConsent,
  PACKAGE,
  saveLogs,
  seedMeeting,
  shareVoice,
} from '../../support/device';
import type { ShareVoice } from '../../support/device/device.types';

// fix/store-native: while the staff app shares the phone's screen and the person is in another
// app, the share service also carries the microphone type and no recording is silenced.

test.describe('voice while sharing the screen', () => {
  test.skip(process.env.DEVICE_APP !== 'staff', 'android-device.yml only (DEVICE_APP=staff)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('the share service is typed screen share and microphone in another app', async () => {
    test.setTimeout(20 * 60_000);
    await setSetting('classroom_phone_share_enabled', true);
    const meeting = await seedMeeting();
    let seen: ShareVoice | undefined;
    let after: ShareVoice | undefined;
    const failed = flows([
      [
        'staff/sign-in',
        { WHO: 'teacher', EMAIL: USERS.teacher.email, PASSWORD: USERS.teacher.password },
      ],
      () => grantRoom(PACKAGE.staff),
      ['teacher/meeting', { MEETING: meeting }],
      ['staff/screen-share', {}],
      () => {
        seen = shareVoice('share-voice-in-other-app');
      },
      ['staff/screen-share-stop', {}],
      () => {
        after = shareVoice('share-voice-stopped');
      },
      ...longConsent('staff'),
    ]);
    saveLogs('share-voice');
    console.log(JSON.stringify({ seen, after }));
    expect(failed).toEqual([]);
    expect(seen).toMatchObject({ shareService: true, microphone: true, silenced: [] });
    expect(after?.shareService).toBe(false);
  });
});
