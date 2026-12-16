import { redirectSystemPath } from '../../../app/+native-intent';

const LESSON = '6f1c2b0e-8a4d-4c1e-9b7a-3d2e1f0a9b8c';

test('a claimed family link is rewritten to its link route, on launch or warm', () => {
  const path = `https://family.ayatalbayan.com/join/${LESSON}`;
  expect(redirectSystemPath({ path, initial: true })).toBe(`/link/join/${LESSON}`);
  expect(redirectSystemPath({ path, initial: false })).toBe(`/link/join/${LESSON}`);
});

test.each([
  'https://app.ayatalbayan.com/join/room-token',
  'https://app.ayatalbayan.com/feedback/abc',
  'ayatalbayanfamily://child/s1',
  '/report/r1?student=s1',
])('any other link comes through as it came: %s', (path) => {
  expect(redirectSystemPath({ path, initial: false })).toBe(path);
});
