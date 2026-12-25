import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { palette, pathKey, t } from '@ab/mobile-kit';
import { useColorScheme } from 'react-native';
import { LeaveScreen } from '@/teaching/stand-in';
import {
  candidate,
  coverList,
  FIRST,
  firstLesson,
  LEAVE_ID,
} from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'f8000000-0000-4000-8000-000000000001' }),
}));

const M = t.hr.phone.lessons;
const LIST = `/lessons/in-leave/${LEAVE_ID}`;
const first = firstLesson().build();

async function show(on = true, permissions = ['lessons.write']) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: on });
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions });
  await renderWithQuery(<LeaveScreen />, client);
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test.each([
  [false, ['lessons.write']],
  [true, ['lessons.read']],
])('part on %s with %j: nothing is asked', async (on, keys) => {
  await show(on, keys);
  expect(screen.getByText(M.off)).toBeTruthy();
  expect(mockApi.requests()).toHaveLength(0);
});

test.each([
  ['hr_part_off', M.off],
  ['not_found', M.gone],
])('404 %s: «%s»', async (code, words) => {
  mockApi.onRead(() => Promise.reject(new ApiError(404, { code })));
  await show();
  expect(await screen.findByText(words)).toBeTruthy();
});

test('loading, then failed: another try', async () => {
  let refuse: (error: Error) => void = () => undefined;
  mockApi.onRead(() => new Promise((_resolve, reject) => (refuse = reject)));
  await show();
  expect(screen.getByLabelText(t.common.loading)).toBeTruthy();
  await act(async () => refuse(new TypeError('Network request failed')));
  expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
});

test('opened after everything was decided: it says so', async () => {
  mockApi.answer('GET', LIST, coverList());
  await show();
  expect(await screen.findByText(M.allDecided)).toBeTruthy();
});

test('while the names are read the page says so and holds their place, then they stand there', async () => {
  let come: (answer: object) => void = () => undefined;
  mockApi.answer('GET', LIST, coverList(first));
  mockApi.answer('GET', `/lessons/${FIRST}/stand-ins`, new Promise((resolve) => (come = resolve)));
  await show();
  expect(await screen.findByLabelText(t.common.loading)).toBeTruthy();
  const rows = { includeHiddenElements: true };
  expect(screen.getAllByTestId('skeleton-card', rows)).toHaveLength(3);
  expect(screen.getByRole('radio', { name: /هدى سمير/ })).toBeChecked();
  expect(screen.getByRole('button', { name: M.save })).toBeEnabled();
  await act(async () => come({ server_now: first.lesson.starts_at, items: [candidate()] }));
  expect(await screen.findByText(M.available.one)).toBeTruthy();
  expect(screen.queryByLabelText(t.common.loading)).toBeNull();
});

test('the names cannot be read: the proposal can still be taken, and read again', async () => {
  mockApi.answer('GET', LIST, coverList(first));
  mockApi.answer('GET', `/lessons/${FIRST}/stand-ins`, Promise.reject(new TypeError('offline')));
  await show();
  expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  expect(screen.queryByLabelText(t.common.loading)).toBeNull();
  expect(screen.getByRole('radio', { name: /هدى سمير/ })).toBeChecked();
  expect(screen.getByRole('button', { name: M.save })).toBeEnabled();
});

test('the chosen teacher is no longer free: nothing is chosen any more', async () => {
  mockApi.answer('GET', LIST, coverList(first));
  const sara = candidate({ id: 'f5000000-0000-4000-8000-000000000002', name: 'سارة حسن' });
  const answer = { server_now: first.lesson.starts_at, items: [sara] };
  mockApi.answer('GET', `/lessons/${FIRST}/stand-ins`, answer);
  await show();
  expect(await screen.findByRole('radio', { name: /سارة حسن/ })).not.toBeChecked();
  expect(screen.getByRole('button', { name: M.save })).toBeDisabled();
});

test('many names: the best first, the rest on request', async () => {
  const items = Array.from({ length: 9 }, (_, i) =>
    candidate({ id: `f5000000-0000-4000-8000-00000000001${i}`, name: `معلمة ${i}` }),
  );
  mockApi.answer('GET', LIST, coverList(first));
  const answer = { server_now: first.lesson.starts_at, items };
  mockApi.answer('GET', `/lessons/${FIRST}/stand-ins`, answer);
  await show();
  await screen.findByRole('radio', { name: /معلمة 0/ });
  expect(screen.queryByRole('radio', { name: /معلمة 8/ })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.portal.more }));
  expect(screen.getByRole('radio', { name: /معلمة 8/ })).toBeTruthy();
});

test('dark: the cards take the dark colours', async () => {
  jest.mocked(useColorScheme).mockReturnValue('dark');
  mockApi.answer('GET', LIST, coverList(first));
  mockApi.onRead(() => ({ server_now: first.lesson.starts_at, items: [candidate()] }));
  await show();
  const drawn = JSON.stringify(screen.toJSON(), (key, value) =>
    key === 'refreshControl' ? null : value,
  );
  expect(drawn).toContain(palette.dark.ink);
  expect(drawn).not.toContain(palette.light.ink);
});
