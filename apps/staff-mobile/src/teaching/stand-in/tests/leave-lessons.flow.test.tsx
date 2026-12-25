import { renderApp, resetApp } from '@/test/app-router'; // first: its jest.mock calls must precede the app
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
import { seedPublicConfig } from '@/test/query';

const M = t.hr.phone.lessons;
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

test('More → the leaves → one lesson decided → back: the number went down', async () => {
  seedPublicConfig(queryClient, { hr_leave_lessons_enabled: true });
  const app = await renderApp({ url: '/more', backend: leaveBackend() });
  await fireEvent.press(await screen.findByRole('button', { name: /حلقتان تحتاجان قرارًا/ }));
  expect(app.pathname()).toBe('/more/leave-lessons');
  await fireEvent.press(await screen.findByRole('button', { name: /إجازة محمود علي/ }));
  expect(app.pathname()).toMatch(/^\/more\/leave-lessons\/f8/);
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
  let answer: (lesson: object) => void = () => undefined;
  const backend = leaveBackend().on(
    'POST /lessons/:id/reschedule',
    () => new Promise((resolve) => (answer = resolve)),
  );
  const app = await renderApp({ url: `/more/leave-lessons/${LEAVE_ID}`, backend });
  await fireEvent.press(await screen.findByRole('button', { name: M.save }));
  await screen.findByRole('button', { name: M.saving });
  await act(async () => pressBack());
  expect(app.pathname()).toBe(`/more/leave-lessons/${LEAVE_ID}`);
  await act(async () => answer(firstLesson().build().lesson));
  expect(await screen.findByText(M.savedAnd)).toBeTruthy();
  await waitFor(() => expect(screen.getByRole('button', { name: t.common.back })).toBeEnabled());
  await act(async () => pressBack());
  expect(app.pathname()).toBe('/more');
});
