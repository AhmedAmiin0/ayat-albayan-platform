import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { aShowCall } from '../../../testing/lesson-call.builder';
import { lessonCallPort } from '../lesson-call.registry';
import { noopLessonCall } from '../lesson-call.noop.adapter';

jest.mock('expo', () => ({ requireOptionalNativeModule: jest.fn(() => null) }));

const native = {
  show: jest.fn(),
  cancel: jest.fn(),
  canUseFullScreenIntent: jest.fn((): unknown => true),
  openFullScreenSettings: jest.fn(),
  answer: jest.fn(),
  decline: jest.fn(),
};
const linked = () => jest.mocked(requireOptionalNativeModule).mockReturnValue(native);
const onPlatform = (os: typeof Platform.OS) => jest.replaceProperty(Platform, 'OS', os);

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  jest.mocked(requireOptionalNativeModule).mockReturnValue(null);
});

test('iOS gets the noop port even with a module: it keeps the visible push', async () => {
  onPlatform('ios');
  linked();
  const port = lessonCallPort();
  expect(port.available).toBe(false);
  port.show(aShowCall());
  expect(native.show).not.toHaveBeenCalled();
  await expect(port.canFullScreen()).resolves.toBe(false);
});

test('an Android build without the module gets the noop port', () => {
  onPlatform('android');
  expect(lessonCallPort().available).toBe(false);
  expect(lessonCallPort()).toBe(noopLessonCall);
});

test('an Android build with the module rings through it', () => {
  onPlatform('android');
  linked();
  const port = lessonCallPort();
  expect(port.available).toBe(true);
  const call = aShowCall();
  port.show(call);
  port.cancel(call.ringId);
  port.openFullScreenSettings();
  port.answer();
  port.decline();
  expect(native.show).toHaveBeenCalledWith(call);
  expect(native.cancel).toHaveBeenCalledWith(call.ringId);
  expect(native.openFullScreenSettings).toHaveBeenCalled();
  expect(native.answer).toHaveBeenCalled();
  expect(native.decline).toHaveBeenCalled();
});

test('the full-screen check: the module’s answer, false for a throw or a non-boolean', async () => {
  onPlatform('android');
  linked();
  await expect(lessonCallPort().canFullScreen()).resolves.toBe(true);
  native.canUseFullScreenIntent.mockReturnValueOnce('yes');
  await expect(lessonCallPort().canFullScreen()).resolves.toBe(false);
  native.canUseFullScreenIntent.mockImplementationOnce(() => {
    throw new Error('context lost');
  });
  await expect(lessonCallPort().canFullScreen()).resolves.toBe(false);
});

test('the noop port does nothing and never throws', async () => {
  expect(() => {
    noopLessonCall.show(aShowCall());
    noopLessonCall.cancel('x');
    noopLessonCall.openFullScreenSettings();
    noopLessonCall.answer();
    noopLessonCall.decline();
  }).not.toThrow();
  await expect(noopLessonCall.canFullScreen()).resolves.toBe(false);
});
