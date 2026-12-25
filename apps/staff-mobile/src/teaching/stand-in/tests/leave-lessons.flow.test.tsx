import { renderApp, resetApp } from '@/test/app-router'; // first: its jest.mock calls must precede the app
import { ApiError } from '@ab/client-core';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { queryClient, t } from '@ab/mobile-kit';
import {
  candidate,
  coverList,
  firstLesson,
  LEAVE_ID,
  leavesOf,
  secondLesson,
} from '@/teaching/stand-in/testing/leave.fixture';
import { FakeBackend } from '@/test/backend';
import { trackBackPress } from '@/test/nav/back-press';
import { pressTab } from '@/test/nav/press-tab';
import { seedPublicConfig } from '@/test/query';

const M = t.hr.phone.lessons;
const PAGE = `/more/leave-lessons/${LEAVE_ID}`;
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(resetApp);
afterEach(() => jest.restoreAllMocks());

/** Two lessons in one leave; a stand-in takes the first off the list. */
function leaveBackend() {
  const open = [firstLesson().build(), secondLesson().build()];
  const moved = firstLesson().build().lesson;
  return new FakeBackend()
    .on('GET /lessons/in-leave', () => leavesOf(open.length))
    .on('GET /lessons/in-leave/:id', () => coverList(...open))
    .on('GET /lessons/:id/stand-ins', () => ({
      server_now: moved.starts_at,
      items: [candidate()],
    }))
    .on('POST /lessons/:id/reschedule', () => {
      open.shift();
      return moved;
    });
}

const pressWhenThere = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));

/** The leave as a person reaches it, so the pages before it lie beneath. */
async function walkToLeave(backend: FakeBackend) {
  seedPublicConfig(queryClient, { hr_leave_lessons_enabled: true });
  const app = await renderApp({ url: '/more', backend });
  await pressWhenThere(/حلقتان تحتاجان قرارًا/);
  expect(app.pathname()).toBe('/more/leave-lessons');
  await pressWhenThere(/إجازة محمود علي/);
  expect(app.pathname()).toBe(PAGE);
  return app;
}

/** A decision the test answers. */
function slowBackend() {
  let settle = { arrive: (): void => undefined, refuse: (_error: Error): void => undefined };
  const answer = new Promise((resolve, reject) => {
    settle = { arrive: () => resolve(firstLesson().build().lesson), refuse: reject };
  });
  const backend = leaveBackend().on('POST /lessons/:id/reschedule', () => answer);
  return { backend, ...settle };
}

async function sendDecision() {
  await pressWhenThere(M.save);
  await screen.findByRole('button', { name: M.saving });
}

test('More → the leaves → one lesson decided → back: the number went down', async () => {
  const app = await walkToLeave(leaveBackend());
  expect(await screen.findByRole('radio', { name: /هدى سمير/, checked: true })).toBeTruthy();
  await press(M.save);
  expect(await screen.findByText(M.savedAnd)).toBeTruthy();
  await press(t.common.back);
  expect(app.pathname()).toBe('/more/leave-lessons');
  expect(await screen.findByText('حلقة واحدة تحتاج قرارًا')).toBeTruthy();
});

test('Android’s back waits for the answer to a decision, then it leaves the page', async () => {
  const pressBack = trackBackPress();
  seedPublicConfig(queryClient, { hr_leave_lessons_enabled: true });
  const { backend, arrive } = slowBackend();
  const app = await renderApp({ url: PAGE, backend });
  await sendDecision();
  await act(async () => pressBack());
  expect(app.pathname()).toBe(PAGE);
  await act(async () => arrive());
  expect(await screen.findByText(M.savedAnd)).toBeTruthy();
  await waitFor(() => expect(screen.getByRole('button', { name: t.common.back })).toBeEnabled());
  await act(async () => pressBack());
  expect(app.pathname()).toBe('/more');
});

test('a press on the open tab does not leave while a decision is sent', async () => {
  const { backend, refuse } = slowBackend();
  const app = await walkToLeave(backend);
  await sendDecision();
  await pressTab(t.mobile.more);
  expect(app.pathname()).toBe(PAGE);
  await act(async () => refuse(new ApiError(409, { code: 'gender_missing' })));
  expect(await screen.findByText(t.hr.standIn.errors.gender_missing)).toBeTruthy();
  await pressTab(t.mobile.more);
  expect(app.pathname()).toBe('/more');
});

test('a sign-out goes to the login at once, whatever is on its way', async () => {
  const { backend } = slowBackend();
  const app = await walkToLeave(backend);
  await sendDecision();
  await app.setGate('out');
  expect(app.pathname()).toBe('/login');
});
