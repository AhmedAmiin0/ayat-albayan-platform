import { growingNativeOn } from '../growing-field.registry';
import { growingLines } from '../growing-lines';

test('iOS 18 and later get the native field: it reports the caret for an emoji', () => {
  expect(growingNativeOn({ os: 'ios', version: '18.0' })).toBe(true);
  expect(growingNativeOn({ os: 'ios', version: '26.1' })).toBe(true);
});

test('older iOS, Android and an unknown version keep React Native’s field', () => {
  expect(growingNativeOn({ os: 'ios', version: '17.5' })).toBe(false);
  expect(growingNativeOn({ os: 'ios', version: undefined })).toBe(false);
  expect(growingNativeOn({ os: 'android', version: 35 })).toBe(false);
  expect(growingNativeOn({ os: 'web', version: '' })).toBe(false);
});

test('the lines that fit the tallest box, never fewer than one', () => {
  expect(growingLines({ maxHeight: 260, lineHeight: 26, pad: 0 })).toBe(10);
  expect(growingLines({ maxHeight: 278, lineHeight: 26, pad: 18 })).toBe(10);
  expect(growingLines({ maxHeight: 10, lineHeight: 26, pad: 18 })).toBe(1);
});
