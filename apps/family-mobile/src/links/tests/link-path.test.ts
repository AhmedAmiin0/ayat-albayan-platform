import { appPathOf, linkUrlOfPath } from '@/links/link-path';

const PUBLIC_ID = 'aaaabbbbccccddddeeeeffff00002222';
const LESSON = '6f1c2b0e-8a4d-4c1e-9b7a-3d2e1f0a9b8c';

describe('appPathOf: the claimed family links open their link routes', () => {
  it.each([
    [`https://app.ayatalbayan.com/report/${PUBLIC_ID}`, `/link/report/${PUBLIC_ID}`],
    [`https://family.ayatalbayan.com/join/${LESSON}`, `/link/join/${LESSON}`],
    [`https://family.ayatalbayan.com/lesson/${LESSON}`, `/link/lesson/${LESSON}`],
    [`https://family.ayatalbayan.com/lesson/${LESSON}/?utm=wa#top`, `/link/lesson/${LESSON}`],
  ])('%s → %s', (url, path) => {
    expect(appPathOf(url)).toBe(path);
  });

  it('keeps a claimed link with no id on its route, where the screen calls it invalid', () => {
    expect(appPathOf('https://family.ayatalbayan.com/join/')).toBe('/link/join/-');
  });

  it.each([
    ['the shared room page', 'https://app.ayatalbayan.com/join/tok123'],
    ['the unclaimed feedback page', 'https://app.ayatalbayan.com/feedback/abc'],
    ["the staff app's report", 'https://app.ayatalbayan.com/teacher-report/abc'],
    ["the staff app's join", `https://api.ayatalbayan.com/join/${LESSON}`],
    ['a short link', 'https://app.ayatalbayan.com/l/abc'],
    ['another host', `https://example.com/report/${PUBLIC_ID}`],
    ['plain http', `http://app.ayatalbayan.com/report/${PUBLIC_ID}`],
    ['an app path', '/child/s1'],
    ['the app scheme', 'ayatalbayanfamily://report/abc'],
  ])('leaves %s alone (null)', (_, url) => {
    expect(appPathOf(url)).toBeNull();
  });
});

describe('linkUrlOfPath: the https link a link route came from', () => {
  it.each([
    [`/link/report/${PUBLIC_ID}`, `https://app.ayatalbayan.com/report/${PUBLIC_ID}`],
    [`/link/join/${LESSON}`, `https://family.ayatalbayan.com/join/${LESSON}`],
    [`/link/lesson/${LESSON}`, `https://family.ayatalbayan.com/lesson/${LESSON}`],
  ])('%s → %s', (path, url) => {
    expect(linkUrlOfPath(path)).toBe(url);
    expect(appPathOf(url)).toBe(path);
  });
});
