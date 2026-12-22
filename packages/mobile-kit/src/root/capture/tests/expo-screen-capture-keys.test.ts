import { allowScreenCaptureAsync, preventScreenCaptureAsync } from 'expo-screen-capture';

// The installed library itself (only its native module is faked): what the expo fallback relies on.
jest.mock('expo-screen-capture/build/ExpoScreenCapture', () => ({
  __esModule: true,
  default: { preventScreenCapture: jest.fn(), allowScreenCapture: jest.fn() },
}));

interface FakeNative {
  default: Record<'preventScreenCapture' | 'allowScreenCapture', jest.Mock>;
}
const NATIVE_PATH = 'expo-screen-capture/build/ExpoScreenCapture';
const mockNative = jest.requireMock<FakeNative>(NATIVE_PATH).default;

beforeEach(() => jest.clearAllMocks());

test('allow reaches native even if prevent was never called with that key', async () => {
  await allowScreenCaptureAsync('never-prevented');
  expect(mockNative.allowScreenCapture).toHaveBeenCalledTimes(1);
});

test('a second prevent with a key it already counts never reaches native', async () => {
  await preventScreenCaptureAsync('k');
  await preventScreenCaptureAsync('k');
  expect(mockNative.preventScreenCapture).toHaveBeenCalledTimes(1);
  await allowScreenCaptureAsync('k');
});
