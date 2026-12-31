import { linkRowOf } from '@ab/shared';
import { appPathOf, linkUrlOf, meetingPageUrl } from '@/links/link-path';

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

  it('encodes the id segment, so a stray character cannot change the route', () => {
    const url = "https://family.ayatalbayan.com/lesson/a%20b:c@d'e";
    expect(appPathOf(url)).toBe("/link/lesson/a%20b%3Ac%40d'e");
  });

  it('a malformed escape is no id: the route opens and its screen calls it invalid', () => {
    expect(appPathOf('https://family.ayatalbayan.com/lesson/%E0%A4%A')).toBe('/link/lesson/-');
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

describe('linkUrlOf: the https link a link route came from', () => {
  it.each([
    [`/link/report/${PUBLIC_ID}`, PUBLIC_ID, `https://app.ayatalbayan.com/report/${PUBLIC_ID}`],
    [`/link/join/${LESSON}`, LESSON, `https://family.ayatalbayan.com/join/${LESSON}`],
    [`/link/lesson/${LESSON}`, LESSON, `https://family.ayatalbayan.com/lesson/${LESSON}`],
  ])('%s → %s', (path, id, url) => {
    expect(linkUrlOf(path, id)).toBe(url);
    expect(appPathOf(url)).toBe(path);
  });

  it('encodes the route id it was given (decoded by the router)', () => {
    expect(linkUrlOf('/link/lesson/a%20b', 'a b/c')).toBe(
      'https://family.ayatalbayan.com/lesson/a%20b%2Fc',
    );
  });

  it.each([
    ['/link/report/-', '-', 'https://app.ayatalbayan.com/'],
    ['/link/join/-', '-', 'https://family.ayatalbayan.com/'],
    ['/link/lesson/', '', 'https://family.ayatalbayan.com/'],
  ])('no real id (%s): the browser opens the host root, never a placeholder', (path, id, url) => {
    expect(linkUrlOf(path, id)).toBe(url);
  });
});

describe('a meeting invitation’s link (docs/81 §6)', () => {
  const TOKEN = 'Ab_-012345678901234567890123456789012345678';
  const ids = `m=${LESSON}&s=11111111-1111-4111-8111-111111111111`;
  const link = `https://family.ayatalbayan.com/join/${TOKEN}`;

  it('keeps the meeting and the student for its screen', () => {
    expect(appPathOf(`${link}?${ids}`)).toBe(`/link/join/${TOKEN}?${ids}`);
    expect(appPathOf(`${link}?${ids}&utm=wa#top`)).toBe(`/link/join/${TOKEN}?${ids}`);
  });

  it('with bad or missing ids, the token alone', () => {
    expect(appPathOf(link)).toBe(`/link/join/${TOKEN}`);
    expect(appPathOf(`${link}?m=x&s=y`)).toBe(`/link/join/${TOKEN}`);
  });

  it('its web page is one no app claims, so it opens in the browser', () => {
    expect(meetingPageUrl(TOKEN)).toBe(`https://app.ayatalbayan.com/m/${TOKEN}`);
    expect(linkRowOf(meetingPageUrl(TOKEN))).toMatchObject({ prefix: '/m/', claimed: false });
  });
});
