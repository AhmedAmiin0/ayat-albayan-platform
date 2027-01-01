import { requireOptionalNativeModule } from 'expo';
import * as ScreenCapture from 'expo-screen-capture';
import type * as Registry from '../capture-guard.registry';

jest.mock('expo', () => ({ requireOptionalNativeModule: jest.fn() }));
jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(async () => undefined),
  allowScreenCaptureAsync: jest.fn(async () => undefined),
  enableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
  disableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
}));

const lookup = jest.mocked(requireOptionalNativeModule);
const lib = jest.mocked(ScreenCapture);

const registryWith = (native: unknown) => {
  lookup.mockReturnValue(native);
  let registry: typeof Registry | undefined;
  jest.isolateModules(() => {
    registry = jest.requireActual<typeof Registry>('../capture-guard.registry');
  });
  if (!registry) throw new Error('registry not loaded');
  return registry.captureGuard;
};

beforeEach(() => jest.clearAllMocks());

test('each phone platform has its own guard, kept the same between calls', () => {
  const captureGuard = registryWith(null);
  expect(captureGuard('android')).toBe(captureGuard('android'));
  expect(captureGuard('ios')).not.toBe(captureGuard('android'));
});

test('android with secure windows: native default and the current window both follow', async () => {
  const setCaptureBlocked = jest.fn();
  const guard = registryWith({ setCaptureBlocked })('android');
  await guard.allow();
  expect(setCaptureBlocked).toHaveBeenCalledWith(false);
  expect(lib.allowScreenCaptureAsync).toHaveBeenCalledTimes(1);
  await guard.block();
  expect(setCaptureBlocked).toHaveBeenLastCalledWith(true);
  expect(lib.preventScreenCaptureAsync).toHaveBeenCalledTimes(1);
});

test('android on an older build: the library alone, nothing missing is called', async () => {
  const guard = registryWith({ show: jest.fn() })('android');
  await expect(guard.block()).resolves.toBeUndefined();
  await expect(guard.allow()).resolves.toBeUndefined();
  expect(lib.preventScreenCaptureAsync).toHaveBeenCalledTimes(1);
});

test('a platform with no native module gets a guard that does nothing and never fails', async () => {
  const guard = registryWith(null)('web');
  await expect(guard.block()).resolves.toBeUndefined();
  await expect(guard.allow()).resolves.toBeUndefined();
});
