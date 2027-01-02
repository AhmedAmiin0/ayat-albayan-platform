import { LESSON, openLink, resetLinks, TOKEN } from './link-harness.fixture';
import { t } from '@ab/mobile-kit';
import { fireEvent, screen } from 'expo-router/testing-library';
import { openBrowserAsync } from 'expo-web-browser';
import { MEETING, routeOf } from './meeting-link.fixture';

// docs/72 Part 6: the sign-in that stands in for a link's screen offers the link's web page too,
// for a reader who is signed in there and not here.

const PAGE = 'https://app.ayatalbayan.com';

beforeEach(resetLinks);

test.each([
  {
    what: 'a lesson',
    route: `/link/join/${TOKEN}`,
    page: `https://api.ayatalbayan.com/join/${TOKEN}`,
  },
  { what: 'a meeting, by its id', route: routeOf(MEETING), page: `${PAGE}/meeting/${MEETING}` },
  {
    what: 'a report',
    route: `/link/teacher-report/${LESSON}`,
    page: `${PAGE}/teacher-report/${LESSON}`,
  },
])('signed out, $what: the sign-in and, by a press, the web page', async ({ route, page }) => {
  const router = await openLink('out', route);
  expect(await screen.findByText(t.auth.loginTitle)).toBeTruthy();
  expect(openBrowserAsync).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: t.appLinks.openInBrowser }));
  expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([[page]]);
  expect(router.pathname()).toBe(route);
  expect(screen.getByText(t.auth.loginTitle)).toBeTruthy();
});
