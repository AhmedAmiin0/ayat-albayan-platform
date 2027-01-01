import { expect, test } from '../../support/core/fixtures';
import {
  captureCheck,
  flows,
  fontScale,
  grantRoom,
  key,
  PACKAGE,
  rebuilds,
  saveLogs,
  seedDeviceFamily,
  shell,
} from '../../support/device';
import type { CaptureResult } from '../../support/device/device.types';

// The family app's windows after Android rebuilt them (fix/store-native): a normal student's
// screens stay black and every window of the package is SECURE; a test pair (docs/56) may capture.

type Shots = Record<string, CaptureResult>;

const brief = (shots: Shots) =>
  Object.fromEntries(
    Object.entries(shots).map(([name, s]) => [
      name,
      {
        app: s.lit.app,
        windows: s.windows.map((w) => `${w.secure ? 'SECURE' : 'open'} ${w.window}`),
      },
    ]),
  );

/** Node's fetch on a kept connection the API closed while the phone ran for minutes. */
const connectionDropped = (error: unknown): boolean =>
  error instanceof TypeError && error.message === 'fetch failed';

/** The second seed follows minutes of phone steps: a dropped connection is opened once more. */
async function seedAfterPhone() {
  try {
    return await seedDeviceFamily(true);
  } catch (error) {
    if (!connectionDropped(error)) throw error;
    return seedDeviceFamily(true);
  }
}

const allBlack = (shots: Shots) =>
  Object.entries(shots).filter(([, s]) => s.lit.app > 0 || !s.windows.every((w) => w.secure));

const anySecure = (shots: Shots) =>
  Object.entries(shots).filter(([, s]) => s.lit.app === 0 || s.windows.some((w) => w.secure));

test.describe('family windows through rebuilds', () => {
  test.skip(process.env.DEVICE_APP !== 'family', 'android-device.yml only (DEVICE_APP=family)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('normal student: black after every rebuild; a test pair still captures', async () => {
    test.setTimeout(40 * 60_000);
    const normal: Shots = {};
    const pair: Shots = {};
    const into = (shots: Shots) => (name: string) => (): void => {
      shots[name] = captureCheck('family', name);
      const focus = shell('dumpsys window | grep -E "mCurrentFocus|mFocusedApp" || true');
      console.log(`SECURE-CHECK focus ${name}: ${focus.replaceAll('\n', ' | ')}`);
    };
    const n = await seedDeviceFamily(false);
    const failed = flows([
      ['family/signed-out', {}],
      fontScale('1.3'),
      ['family/country-open', {}],
      into(normal)('secure-00-modal-after-rebuild'),
      () => key('KEYCODE_BACK'),
      fontScale('1.0'),
      ['family/sign-in', { CODE: n.first.code, PASSWORD: n.password }],
      into(normal)('secure-01-home'),
      ...rebuilds('family', into(normal), 'secure-1'),
      () => grantRoom(PACKAGE.family),
      ['family/room-join', {}],
      into(normal)('secure-20-room'),
      ...rebuilds('family', into(normal), 'secure-2'),
    ]);
    console.log(`SECURE-CHECK normal ${JSON.stringify(brief(normal))}`);
    expect(Object.keys(normal).length).toBeGreaterThan(8);
    expect.soft(allBlack(normal).map(([name]) => name)).toEqual([]);
    const t = await seedAfterPhone();
    const failedPair = flows([
      ['family/sign-in', { CODE: t.first.code, PASSWORD: t.password }],
      into(pair)('pair-01-home'),
      ...rebuilds('family', into(pair), 'pair-1'),
    ]);
    saveLogs('family-secure');
    console.log(`SECURE-CHECK pair ${JSON.stringify(brief(pair))}`);
    console.log(`SECURE-CHECK failed flows ${JSON.stringify([...failed, ...failedPair])}`);
    expect(anySecure(pair).map(([name]) => name)).toEqual([]);
    expect([...failed, ...failedPair]).toEqual([]);
  });
});
