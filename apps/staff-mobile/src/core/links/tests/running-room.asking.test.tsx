import { LESSON, mockAnswers, pass, resetLinks, TOKEN } from './link-harness.fixture';
import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { ASKING, LATER, STAY } from './link-app.fixture';
import { linkOf, MEETING, notOpenYet } from './meeting-link.fixture';
import { enterRoom, ROOM_PATH, undisturbed, UNDISTURBED } from './running-room.fixture';
import { pressLink } from './warm-link.fixture';

// docs/72 Part 6: a shared lesson's report form asks before it is left. Between a running room and
// a link, it asks on the form, never beneath the link's screen.

const FORM = `/teacher/today/report/${ASKING}`;
const SENT = `https://api.ayatalbayan.com/join/${TOKEN}`;
const ask = jest.spyOn(Alert, 'alert');

const old = () => Promise.reject(new ApiError(404));
const open = () => ({ where: 'classroom', lesson_id: LESSON, url: null });

beforeEach(async () => {
  await resetLinks();
  mockAnswers.join = old;
  mockAnswers.roomJoin = notOpenYet;
});

async function writeReport() {
  const router = await enterRoom('teacher', '/teacher/today');
  await pressLink(`https://app.ayatalbayan.com/teacher-report/${ASKING}`);
  expect(router.pathname()).toBe(FORM);
  return router;
}

/** Presses a button of the one question asked. */
async function answer(text: string): Promise<void> {
  expect(ask).toHaveBeenCalledTimes(1);
  const pressed = ask.mock.calls[0]?.[2]?.find((button) => button.text === text);
  await act(async () => pressed?.onPress?.());
  await pass(1_000);
}

test.each([
  ['a meeting’s link', linkOf(MEETING), old],
  ['a link that is none', 'https://api.ayatalbayan.com/join/abc', old],
  ['an old lesson’s link', SENT, old],
  ['the link of a lesson open now', SENT, open],
])('%s: the form asks once and in front; «later» is the running room', async (_, link, read) => {
  const router = await writeReport();
  mockAnswers.join = read;
  await pressLink(link);
  await pass(1_000);
  expect(router.pathname()).toBe(FORM);
  await answer(LATER);
  expect(router.pathname()).toBe(ROOM_PATH);
  expect(undisturbed()).toEqual(UNDISTURBED);
});

test('«write it now» is the form, with nothing over it', async () => {
  const router = await writeReport();
  await pressLink(linkOf(MEETING));
  await pass(1_000);
  await answer(STAY);
  expect(router.pathname()).toBe(FORM);
  expect(screen.getByText(`report-form ${ASKING}`)).toBeTruthy();
  expect(undisturbed()).toEqual(UNDISTURBED);
});

test('home while the link is still read: the same question, on the form', async () => {
  const router = await writeReport();
  mockAnswers.join = () => new Promise(() => undefined);
  await pressLink(SENT);
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.home }));
  expect(router.pathname()).toBe(FORM);
  await answer(LATER);
  expect(router.pathname()).toBe(ROOM_PATH);
});
