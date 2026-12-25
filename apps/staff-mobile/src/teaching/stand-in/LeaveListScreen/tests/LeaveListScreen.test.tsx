import { ApiError, refreshStandIns } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { pathKey, t } from '@ab/mobile-kit';
import { LeaveListScreen } from '@/teaching/stand-in';
import { LEAVE_ID, leavesOf } from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canDismiss: jest.fn(() => false),
    push: jest.fn(),
    replace: jest.fn(),
  },
}));

const M = t.hr.phone.lessons;
const PATH = '/lessons/in-leave';

/** TanStack Query tells the screen a tick after a read starts. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

async function show(on = true, permissions = ['lessons.write']) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: false, hr_leave_lessons_enabled: on });
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions });
  await renderWithQuery(<LeaveListScreen />, client);
  await act(tick);
  return client;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('a leave: whose it is, what is left and its next lesson; a press opens it', async () => {
  mockApi.answer('GET', PATH, leavesOf(3));
  await show();
  const name = M.leaveOf.replace('{teacher}', 'محمود علي');
  expect(await screen.findByText('3 حلقات تحتاج قرارًا')).toBeTruthy();
  expect(screen.getByText(/18 يناير/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(name) }));
  expect(router.push).toHaveBeenCalledWith(`/more/leave-lessons/${LEAVE_ID}`);
});

test('nothing left: it says so', async () => {
  mockApi.answer('GET', PATH, leavesOf(0));
  await show();
  expect(await screen.findByText(M.empty)).toBeTruthy();
});

test.each([
  ['switched off', false, ['lessons.write']],
  ['without the right', true, ['lessons.read']],
])('%s: nothing is asked and the page says it is off', async (_why, on, keys) => {
  await show(on, keys);
  expect(screen.getByText(M.off)).toBeTruthy();
  expect(mockApi.requests()).toHaveLength(0);
});

test('switched off since the phone last heard: 404 reads as off', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(404, { code: 'hr_part_off' })));
  await show();
  expect(await screen.findByText(M.off)).toBeTruthy();
});

test('a failed read offers another try', async () => {
  mockApi.onRead(() => Promise.reject(new TypeError('Network request failed')));
  await show();
  expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  mockApi.answer('GET', PATH, leavesOf(1));
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText('حلقة واحدة تحتاج قرارًا')).toBeTruthy();
});

test('a read nobody pulled for never shows the pull spinner; the person’s own pull does', async () => {
  const pull = () => screen.getByTestId('refresh-page').props.refreshControl.props;
  mockApi.answer('GET', PATH, leavesOf(3));
  const client = await show();
  mockApi.answer('GET', PATH, new Promise(() => undefined));
  refreshStandIns(client, { kind: 'lesson.stand_in_set' });
  await act(tick);
  expect(mockApi.reads()).toHaveLength(2);
  expect(pull().refreshing).toBe(false);
  await act(async () => pull().onRefresh());
  expect(pull().refreshing).toBe(true);
});
