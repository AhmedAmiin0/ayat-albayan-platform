import * as Sharing from 'expo-sharing';
import { redirectSystemPath } from '../../../../app/+native-intent';

jest.mock('expo-sharing', () => ({ getSharedPayloads: jest.fn(() => []) }));
const payloads = jest.mocked(Sharing.getSharedPayloads);
const TEXT = { value: 'hello', shareType: 'text' as const, mimeType: 'text/plain' };
const LESSON = '7f0c2b9e-6f4a-4c1d-9a51-2f3c8e1d4b60';
const open = (path: string) => redirectSystemPath({ path, initial: true });

beforeEach(() => payloads.mockReturnValue([]));

test('the claimed staff links open their in-app routes', () => {
  expect(open(`https://app.ayatalbayan.com/teacher-report/${LESSON}`)).toBe(
    `/link/teacher-report/${LESSON}`,
  );
  expect(open('https://api.ayatalbayan.com/join/abcDEF1234.sig')).toBe('/link/join/abcDEF1234.sig');
});

test('an Android share still opens the share screen, and home once it was read', () => {
  payloads.mockReturnValue([TEXT]);
  expect(open('ayatalbayan://expo-sharing')).toBe('/share');
  payloads.mockReturnValue([]);
  expect(open('ayatalbayan://expo-sharing')).toBe('/');
});

test.each([
  'https://app.ayatalbayan.com/join/abc.def',
  'https://family.ayatalbayan.com/lesson/abc',
  'https://app.ayatalbayan.com/report/abc',
  'https://example.com/join/abc',
  'ayatalbayan://pay-done?token=t&r=done',
])('%s is left as it came', (url) => {
  expect(open(url)).toBe(url);
});
