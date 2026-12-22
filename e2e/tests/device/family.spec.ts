import { expect, test } from '../../support/core/fixtures';
import { captureCheck, dumpUi, saveLogs, seedDeviceFamily, tryFlow } from '../../support/device';

// The family app (release APK) on the Android emulator: android-device.yml runs it with
// DEVICE_APP=family, every other e2e run skips it. A normal student (not a test account, docs/56)
// signs in, so every screen must come out black in a screen capture.

const TABS = [
  ['الجدول', 'schedule'],
  ['التقارير', 'reports'],
  ['حسابي', 'account'],
  ['الرئيسية', 'home'],
] as const;

test.describe('the family app on a phone', () => {
  test.skip(process.env.DEVICE_APP !== 'family', 'android-device.yml only (DEVICE_APP=family)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('a normal student signs in, opens each tab, and nothing can be captured', async () => {
    test.setTimeout(40 * 60_000);
    const family = await seedDeviceFamily(false);
    const failed: string[] = [];
    const flow = (name: string, values: Record<string, string>): void => {
      failed.push(...(tryFlow(name, values) ? [] : [name]));
    };
    flow('family/sign-in', { CODE: family.first.code, PASSWORD: family.password });
    dumpUi('family-03-home');
    const capture = [captureCheck('family', 'capture-home')];
    for (const [tab, name] of TABS) {
      flow('family/tab', { TAB: tab, SHOT: `family-tab-${name}` });
      dumpUi(`family-tab-${name}`);
      capture.push(captureCheck('family', `capture-tab-${name}`));
    }
    saveLogs('family');
    expect(failed).toEqual([]);
    expect(capture.map((c) => c.lit.app)).toEqual(capture.map(() => 0));
  });
});
