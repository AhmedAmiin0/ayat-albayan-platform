import {
  joinReads,
  mockAnswers,
  mockApi,
  mockSignOut,
  openLink,
  pass,
  resetLinks,
  TOKEN,
} from './link-harness.fixture';
import { t } from '@ab/mobile-kit';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { openBrowserAsync, WebBrowserResultType } from 'expo-web-browser';
import { linkOf, MEETING, refuse } from './meeting-link.fixture';
import { back } from './running-room.fixture';
import { catchLinks, pressLink } from './warm-link.fixture';

// docs/72 Part 6: a teacher's lesson link pressed by an admin, an assistant or a salesperson, in
// the teacher's chat or a forwarded text: its web page, where their own sign-in decides.

const LINK = `/link/join/${TOKEN}`;
const SENT = `https://api.ayatalbayan.com/join/${TOKEN}`;
const opened = jest.mocked(openBrowserAsync);
const wrongAccount = () => screen.queryByText(t.appLinks.wrongAccountBody);

/** A chat with a teacher, over the admin's landing, where the link is pressed. */
const CHAT = '/inbox/thread/1';
async function readChat() {
  const router = await openLink('admin', '/');
  await act(async () => nav.push(CHAT));
  return router;
}

beforeEach(async () => {
  await resetLinks();
  catchLinks();
});

test.each([
  ['admin', 'admin-today'],
  ['assistant', 'assistant-lessons'],
  ['sales', 'sales-more'],
] as const)(
  '%s: the page opens once, their landing beneath, nothing is read',
  async (role, home) => {
    await openLink(role, LINK);
    await pass(1_000);
    expect(opened.mock.calls).toEqual([[SENT]]);
    expect(await screen.findByText(home)).toBeTruthy();
    expect(wrongAccount()).toBeNull();
    expect([joinReads().length, mockApi.writes().length]).toEqual([0, 0]);
  },
);

test('no browser opened: whose link it is, the browser again, and a sign-out', async () => {
  opened.mockRejectedValueOnce(new Error('no browser'));
  await openLink('admin', LINK);
  await pass(1_000);
  expect(wrongAccount()).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.appLinks.openInBrowser }));
  expect(opened.mock.calls).toEqual([[SENT], [SENT]]);
  await fireEvent.press(screen.getByRole('button', { name: t.appLinks.signOut }));
  expect(mockSignOut).toHaveBeenCalledTimes(1);
});

const PRESSED = [
  { what: 'a teacher’s lesson link', link: SENT, page: SENT },
  {
    what: 'the link of a meeting they may not enter',
    link: linkOf(MEETING),
    page: `https://app.ayatalbayan.com/meeting/${MEETING}`,
  },
];

test.each(PRESSED)('$what, in a chat: its page, and the chat beneath it', async (pressed) => {
  mockAnswers.roomJoin = refuse(403);
  const router = await readChat();
  await pressLink(pressed.link);
  await pass(1_000);
  expect(opened.mock.calls).toEqual([[pressed.page]]);
  expect(router.pathname()).toBe(CHAT);
  await back();
  expect(router.pathname()).toBe('/');
  expect(nav.canGoBack()).toBe(false);
});

test('another chat opened meanwhile: closing the page leaves it in front', async () => {
  let close: () => void = () => undefined;
  opened.mockImplementationOnce(
    () => new Promise((done) => (close = () => done({ type: WebBrowserResultType.DISMISS }))),
  );
  const router = await readChat();
  await pressLink(SENT);
  await pass(1_000);
  await act(async () => nav.push('/inbox/thread/2'));
  await act(async () => close());
  await pass(1_000);
  expect(router.pathname()).toBe('/inbox/thread/2');
});
