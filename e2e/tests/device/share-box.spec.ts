import { expect, test } from '../../support/core/fixtures';
import {
  flows,
  longConsent,
  saveLogs,
  seedDeviceFamily,
  teacherAllowsShare,
  teacherInRoom,
} from '../../support/device';
import { MEDIA_FLAGS } from '../../support/teaching/classroom-live';

// The same student shares the screen again and again, each time after a long read of Android's own
// box, until the room drops the phone or ROUNDS are over (a rare drop needs many tries).

const ROUNDS = 7;

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('android asks to share the screen', () => {
  test.skip(process.env.DEVICE_APP !== 'family', 'android-device.yml only (DEVICE_APP=family)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('the student stays in the lesson every time', async ({ browser }) => {
    test.setTimeout(45 * 60_000);
    const family = await seedDeviceFamily(true);
    const failed = flows([
      ['family/sign-in', { CODE: family.first.code, PASSWORD: family.password }],
      ['family/room-join', {}],
    ]);
    const teacher = await teacherInRoom(browser, family.lessonId);
    failed.push(...flows([['family/share-ask', {}]]));
    await teacherAllowsShare(teacher);
    for (let round = 1; round <= ROUNDS && failed.length === 0; round += 1) {
      failed.push(...flows(longConsent('family')));
      console.log(`BOX round ${round} ${new Date().toISOString()} failed ${failed.join(',')}`);
    }
    saveLogs('share-box');
    await teacher.context().close();
    expect(failed).toEqual([]);
  });
});
