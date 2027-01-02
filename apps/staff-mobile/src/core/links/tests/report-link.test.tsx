import {
  invalid,
  joinReads,
  LESSON,
  mockSignOut,
  moveGate,
  openLink,
  resetLinks,
  TOKEN,
} from './link-harness.fixture';
import { fireEvent, screen } from 'expo-router/testing-library';
import { openBrowserAsync } from 'expo-web-browser';
import { t } from '@ab/mobile-kit';

const STUDENT = '30000000-0000-4000-8000-000000000008';

beforeEach(resetLinks);

test('a teacher report link opens the report form, replacing the link route', async () => {
  const router = await openLink('teacher', `/link/teacher-report/${LESSON}`);
  expect(await screen.findByText(`report-form ${LESSON}`)).toBeTruthy();
  expect(router.pathname()).toBe(`/teacher/today/report/${LESSON}`);
});

test('a link that names a student opens the form on that student', async () => {
  const router = await openLink('teacher', `/link/teacher-report/${LESSON}?student=${STUDENT}`);
  expect(await screen.findByText(`report-form ${LESSON}`)).toBeTruthy();
  expect(router.search()).toEqual({ lessonId: LESSON, student: STUDENT });
});

test('an old signed-token report link shows the invalid-link screen, signed in or not', async () => {
  await openLink('teacher', '/link/teacher-report/abc.def');
  expect(await invalid()).toBeTruthy();
  await openLink('out', '/link/teacher-report/abc.def');
  expect(await invalid()).toBeTruthy();
});

test('the browser tab opens the report link as it was sent', async () => {
  await openLink('teacher', '/link/teacher-report/abc.def');
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.openInBrowser }));
  expect(openBrowserAsync).toHaveBeenCalledWith(
    'https://app.ayatalbayan.com/teacher-report/abc.def',
  );
});

test('signed out: the sign-in shows, then the report form once the gate moves', async () => {
  const router = await openLink('out', `/link/teacher-report/${LESSON}`);
  expect(await screen.findByText(t.auth.loginTitle)).toBeTruthy();
  expect(router.pathname()).toBe(`/link/teacher-report/${LESSON}`);
  await moveGate('teacher');
  expect(await screen.findByText(`report-form ${LESSON}`)).toBeTruthy();
  expect(screen.queryByText('login-screen')).toBeNull();
});

test.each(['admin', 'sales', 'assistant'] as const)(
  '%s opening a teacher link is told it is another account’s, never reading the target',
  async (role) => {
    await openLink(role, `/link/teacher-report/${LESSON}`);
    expect(await screen.findByText(t.appLinks.wrongAccountBody)).toBeTruthy();
    await openLink(role, `/link/join/${TOKEN}`);
    expect(await screen.findByText(t.appLinks.wrongAccountBody)).toBeTruthy();
    expect(joinReads()).toEqual([]);
  },
);

test('the wrong account signs out from the link screen, to sign in as the teacher', async () => {
  await openLink('admin', `/link/join/${TOKEN}`);
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.signOut }));
  expect(mockSignOut).toHaveBeenCalledTimes(1);
});

test('an invalid link for the teacher offers no sign-out', async () => {
  await openLink('teacher', '/link/teacher-report/abc.def');
  expect(await screen.findByText(t.appLinks.invalidBody)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.appLinks.signOut })).toBeNull();
});

test.each([
  ['teacher', 'teacher-today'],
  ['admin', 'admin-today'],
] as const)('the home button takes a %s to that tree’s own landing', async (role, home) => {
  await openLink(role, '/link/teacher-report/abc.def');
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.home }));
  expect(await screen.findByText(home)).toBeTruthy();
});
