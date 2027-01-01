import { requireOptionalNativeModule } from 'expo';
import { nativeCaptureGuard } from '../capture-guard.native.adapter';

jest.mock('expo', () => ({ requireOptionalNativeModule: jest.fn() }));

const lookup = jest.mocked(requireOptionalNativeModule);

beforeEach(() => jest.clearAllMocks());

test('a build with secure windows: block and allow set the native default for every window', async () => {
  const setCaptureBlocked = jest.fn();
  lookup.mockReturnValue({ setCaptureBlocked });
  const guard = nativeCaptureGuard();
  await guard?.block();
  await guard?.allow();
  expect(lookup).toHaveBeenCalledWith('LessonCall');
  expect(setCaptureBlocked.mock.calls).toEqual([[true], [false]]);
});

test('allow lifts the native default even when block was never called (a test pair at launch)', async () => {
  const setCaptureBlocked = jest.fn();
  lookup.mockReturnValue({ setCaptureBlocked });
  await nativeCaptureGuard()?.allow();
  expect(setCaptureBlocked).toHaveBeenCalledWith(false);
});

test('every call reaches native: a remount after a rebuilt activity is never skipped', async () => {
  const setCaptureBlocked = jest.fn();
  lookup.mockReturnValue({ setCaptureBlocked });
  const guard = nativeCaptureGuard();
  await guard?.block();
  await guard?.block();
  expect(setCaptureBlocked).toHaveBeenCalledTimes(2);
});

test('an older build without the module: no native guard', () => {
  lookup.mockReturnValue(null);
  expect(nativeCaptureGuard()).toBeNull();
});

test('an older build whose lesson-call module lacks the function: no native guard', () => {
  lookup.mockReturnValue({ show: jest.fn(), cancel: jest.fn() });
  expect(nativeCaptureGuard()).toBeNull();
});

test('a native refusal rejects, so the hook logs it', async () => {
  lookup.mockReturnValue({
    setCaptureBlocked: () => {
      throw new Error('refused');
    },
  });
  await expect(nativeCaptureGuard()?.block()).rejects.toThrow('refused');
});
