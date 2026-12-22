import { expect, test } from '../../support/core/fixtures';
import { USERS } from '../../support/core/users';
import { dumpUi, HELPER, saveLogs, seedStaffScene, tryFlow } from '../../support/device';

// The staff app (release APK) on the Android emulator: android-device.yml runs it with
// DEVICE_APP=staff, every other e2e run skips it. Each step leaves a screenshot and its view tree
// in SHOTS; a failed flow is listed at the end and never hides the next one.

const TABS = [
  ['الجدول', 'schedule'],
  ['المحادثات', 'chats'],
  ['الطلاب', 'students'],
  ['المزيد', 'more'],
  ['اليوم', 'today'],
] as const;

const PEOPLE = [
  ['admin', USERS.admin],
  ['teacher', USERS.teacher],
  ['helper', HELPER],
] as const;

test.describe('the staff app on a phone', () => {
  test.skip(process.env.DEVICE_APP !== 'staff', 'android-device.yml only (DEVICE_APP=staff)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('every role signs in and opens each tab', async () => {
    test.setTimeout(40 * 60_000);
    await seedStaffScene();
    const failed: string[] = [];
    const flow = (name: string, values: Record<string, string>): void => {
      failed.push(...(tryFlow(name, values) ? [] : [`${values.WHO ?? ''} ${name}`]));
    };
    for (const [who, user] of PEOPLE) {
      flow('staff/sign-in', { WHO: who, EMAIL: user.email, PASSWORD: user.password });
      dumpUi(`${who}-03-home`);
      for (const [tab, name] of TABS) {
        flow('staff/tab', { WHO: who, TAB: tab, SHOT: `${who}-tab-${name}` });
        dumpUi(`${who}-tab-${name}`);
      }
    }
    saveLogs('staff');
    expect(failed).toEqual([]);
  });
});
