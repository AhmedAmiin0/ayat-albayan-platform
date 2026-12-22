import { expect, test } from '../../support/core/fixtures';
import {
  captureCheck,
  dumpUi,
  flows,
  lifecycle,
  recordProbe,
  saveAppLog,
  saveLogs,
  seedDeviceFamily,
} from '../../support/device';
import type { CaptureResult } from '../../support/device/device.types';

// The family app (release APK) on the Android emulator: android-device.yml runs it with
// DEVICE_APP=family, every other e2e run skips it. A normal student (not a test account, docs/56)
// signs in, so every screen must come out black in a screen capture.

const TABS = ['الجدول', 'التقارير', 'حسابي', 'الرئيسية'] as const;

test.describe('the family app on a phone', () => {
  test.skip(process.env.DEVICE_APP !== 'family', 'android-device.yml only (DEVICE_APP=family)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('a normal student signs in, opens each tab, and nothing can be captured', async () => {
    test.setTimeout(45 * 60_000);
    const family = await seedDeviceFamily(false);
    const capture: CaptureResult[] = [];
    const recorded: number[] = [];
    const check = (name: string) => (): void => {
      capture.push(captureCheck('family', name));
      recorded.push(recordProbe(name));
    };
    const failed = flows([
      ['family/country-modal', {}],
      check('capture-00-country-modal'),
      ['family/sign-in', { CODE: family.first.code, PASSWORD: family.password }],
      () => dumpUi('family-home'),
      () => saveAppLog('family', 'family-after-sign-in'),
      check('capture-01-home'),
      ...TABS.flatMap((tab, i) => [
        ['family/tab', { TAB: tab, SHOT: `family-1${i}-tab` }] as const,
        check(`capture-1${i}-tab`),
      ]),
      ['family/room-join', {}],
      () => dumpUi('family-room'),
      check('capture-20-room'),
      ...lifecycle('family', check),
    ]);
    saveLogs('family');
    expect(failed).toEqual([]);
    expect(capture.map((c) => c.lit.app)).toEqual(capture.map(() => 0));
    expect(recorded).toEqual(recorded.map(() => 0));
  });
});
