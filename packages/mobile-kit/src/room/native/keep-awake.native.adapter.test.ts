import { requireOptionalNativeModule } from 'expo';
import { nativeKeepAwake } from './keep-awake.native.adapter';

jest.mock('expo', () => ({ requireOptionalNativeModule: jest.fn(() => null) }));

const native = {
  activate: jest.fn(() => Promise.resolve(true)),
  deactivate: jest.fn(() => Promise.resolve(true)),
};
const settle = () => new Promise<void>((done) => setImmediate(done));

afterEach(() => {
  jest.clearAllMocks();
  jest.mocked(requireOptionalNativeModule).mockReturnValue(null);
});

test('turns expo-keep-awake on and off under the room tag', async () => {
  jest.mocked(requireOptionalNativeModule).mockReturnValue(native);
  const screen = nativeKeepAwake();
  screen.keepOn();
  screen.allowOff();
  await settle();
  expect(requireOptionalNativeModule).toHaveBeenCalledWith('ExpoKeepAwake');
  expect(native.activate).toHaveBeenCalledWith('ab-room');
  expect(native.deactivate).toHaveBeenCalledWith('ab-room');
});

test('does nothing on a build without the module', async () => {
  const screen = nativeKeepAwake();
  expect(() => {
    screen.keepOn();
    screen.allowOff();
  }).not.toThrow();
  await settle();
  expect(native.activate).not.toHaveBeenCalled();
});

test('swallows a native failure, thrown or rejected', async () => {
  jest.mocked(requireOptionalNativeModule).mockReturnValue({
    activate: () => Promise.reject(new Error('no activity')),
    deactivate: () => {
      throw new Error('gone');
    },
  });
  const screen = nativeKeepAwake();
  expect(() => {
    screen.keepOn();
    screen.allowOff();
  }).not.toThrow();
  await settle();
});
