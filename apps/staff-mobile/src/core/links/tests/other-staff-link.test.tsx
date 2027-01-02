import {
  joinReads,
  mockApi,
  mockSignOut,
  openLink,
  pass,
  resetLinks,
  TOKEN,
} from './link-harness.fixture';
import { t } from '@ab/mobile-kit';
import { fireEvent, screen } from 'expo-router/testing-library';
import { openBrowserAsync } from 'expo-web-browser';

// docs/72 Part 6: a teacher's lesson link pressed by an admin, an assistant or a salesperson, in
// the teacher's chat or a forwarded text: its web page, where their own sign-in decides.

const LINK = `/link/join/${TOKEN}`;
const SENT = `https://api.ayatalbayan.com/join/${TOKEN}`;
const opened = jest.mocked(openBrowserAsync);
const wrongAccount = () => screen.queryByText(t.appLinks.wrongAccountBody);

beforeEach(resetLinks);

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
