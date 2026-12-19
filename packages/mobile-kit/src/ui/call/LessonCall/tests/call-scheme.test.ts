import { callSchemeOf } from '../call-scheme';

test.each([
  ['dark', 'light', 'dark'],
  ['light', 'dark', 'light'],
  ['auto', 'dark', 'dark'],
  ['auto', 'light', 'light'],
  ['auto', null, 'light'],
  ['auto', undefined, 'light'],
] as const)('the app choice %s over the phone %s → %s', (pref, phone, scheme) => {
  expect(callSchemeOf(pref, phone)).toBe(scheme);
});
