import { claimedRows } from '@ab/shared';
import { staffLinkRedirect } from '@/core/links/staff-link-redirect';
import { IN_APP_ROUTES, sentLink, STAFF_ROWS } from '@/core/links/staff-links';

const LESSON = '7f0c2b9e-6f4a-4c1d-9a51-2f3c8e1d4b60';
const keyOf = (row: { host: string; prefix: string }) => `${row.host}${row.prefix}`;

test('the app opens exactly the rows the shared link table gives the staff app', () => {
  const rows = claimedRows('staff').map(keyOf);
  expect(Object.values(STAFF_ROWS).map(keyOf).toSorted()).toEqual(rows.toSorted());
});

test('each in-app route sits under /link at its row’s prefix', () => {
  expect(IN_APP_ROUTES).toEqual({
    teacherReport: '/link/teacher-report/',
    teacherJoin: '/link/join/',
  });
});

test('the sent link takes its host and prefix from the shared table', () => {
  expect(sentLink('teacherReport', 'abc')).toBe('https://app.ayatalbayan.com/teacher-report/abc');
  expect(sentLink('teacherJoin', 't.s')).toBe('https://api.ayatalbayan.com/join/t.s');
});

test('a teacher report link opens its in-app route, query and fragment dropped', () => {
  const url = `https://app.ayatalbayan.com/teacher-report/${LESSON}?utm=wa#top`;
  expect(staffLinkRedirect(url)).toBe(`/link/teacher-report/${LESSON}`);
});

test('a teacher join link on the api host opens its in-app route', () => {
  expect(staffLinkRedirect('https://api.ayatalbayan.com/join/abcDEF123_.sig-9')).toBe(
    '/link/join/abcDEF123_.sig-9',
  );
});

test('the rest of the path stays one segment, so a malformed link still reaches the screen', () => {
  expect(staffLinkRedirect('https://app.ayatalbayan.com/teacher-report/a/b')).toBe(
    '/link/teacher-report/a%2Fb',
  );
  expect(staffLinkRedirect('https://api.ayatalbayan.com/join/')).toBe('/link/join/-');
});

test.each([
  ['a customer report', 'https://app.ayatalbayan.com/report/abc'],
  ['a family lesson', 'https://family.ayatalbayan.com/join/abc'],
  ['a shared guest room token', 'https://app.ayatalbayan.com/join/abc.def'],
  ['a shared meeting', 'https://api.ayatalbayan.com/meet/abc'],
  ['a short link', 'https://app.ayatalbayan.com/l/abc'],
  ['an unknown host', 'https://example.com/teacher-report/abc'],
  ['plain http', `http://app.ayatalbayan.com/teacher-report/${LESSON}`],
  ['an app path', '/teacher/today'],
  ['the Stripe return', 'ayatalbayan://pay-done?token=t&r=done'],
  ['garbage', '::not a url::'],
  ['nothing', ''],
])('%s is left as it came', (_name, url) => {
  expect(staffLinkRedirect(url)).toBe(url);
});
