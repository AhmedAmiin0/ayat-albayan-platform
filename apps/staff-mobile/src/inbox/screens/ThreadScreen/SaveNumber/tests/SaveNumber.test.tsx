import type { ThreadView } from '@ab/shared';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { cachedThread, detail, PHONE, uid } from '@/inbox/shared/thread-fixtures';
import { busyButton, button, cacheOf, forget, show } from './save-number.testing';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const neverAnswers = () => new Promise(() => undefined);

beforeEach(() => {
  mockApi.reset();
  forget();
});

test('a chat the academy started: one button that says what it does', async () => {
  await show(cacheOf());
  expect(screen.getByText(t.inbox.saveNumber.action)).toBeTruthy();
  expect(button()).toBeEnabled();
});

test.each<[string, Partial<ThreadView>]>([
  ['a lead', { lead_id: uid('a1'), lead_status: 'new' }],
  ['a family', { guardian_id: uid('g1') }],
  ['a teacher', { teacher_id: uid('t1') }],
])('the number of %s: no button', async (_who, patch) => {
  await show(cacheOf(patch));
  expect(screen.queryByRole('button')).toBeNull();
});

test('nothing answered yet, or no chat with the number: no button', async () => {
  await show(undefined);
  expect(screen.queryByRole('button')).toBeNull();
  await show(cachedThread(detail([], { thread: null })));
  expect(screen.queryByRole('button')).toBeNull();
});

test('a teacher never saves a number, not even on a chat with nobody behind it', async () => {
  await show(cacheOf(), { mode: { kind: 'teacher', teacherId: uid('t1') } });
  expect(screen.queryByRole('button')).toBeNull();
});

test('a press sends the number alone; until the answer the button is off and says so', async () => {
  let finish: (answer: unknown) => void = () => undefined;
  mockApi.onWrite(() => new Promise((resolve) => (finish = resolve)));
  await show(cacheOf());
  await fireEvent.press(button());
  const busy = await busyButton();
  expect(busy).toBeDisabled();
  expect(busy).toBeBusy();
  await fireEvent.press(busy);
  const path = `/threads/${encodeURIComponent(PHONE)}/lead`;
  expect(mockApi.writes()).toEqual([{ method: 'POST', path }]);
  await act(async () => finish({ lead_id: uid('a1'), created: true }));
  await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
});

test('two presses before the button could go off save once', async () => {
  mockApi.onWrite(neverAnswers);
  await show(cacheOf());
  const press = button().props.onClick as () => void;
  await act(async () => {
    press();
    press();
  });
  expect(mockApi.writes()).toHaveLength(1);
});

test('left and opened again while it saves: still busy, never offered a second time', async () => {
  mockApi.onWrite(neverAnswers);
  const client = await show(cacheOf());
  await fireEvent.press(button());
  await busyButton();
  await screen.unmount();
  await show(cacheOf(), { client });
  expect(await busyButton()).toBeDisabled();
});
