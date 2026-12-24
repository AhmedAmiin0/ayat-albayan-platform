import type { Permission } from '@ab/catalog';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { rowsIn, rulesIn } from '@/test/inset-rules';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { MoreScreen } from '@/more/screens/MoreScreen/MoreScreen';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const M = t.hr.phone.lessons;
const PATH = '/lessons/in-leave';
const asked = () => mockApi.reads().filter(({ path }) => path === PATH);
const row = () => screen.queryByRole('button', { name: new RegExp(M.title) });

async function show(on: boolean, can?: (key: Permission) => boolean) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: on });
  await renderWithQuery(<MoreScreen {...(can ? { can } : {})} />, client);
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.answer('GET', PATH, { server_now: '2027-01-16T08:00:00.000Z', left: 5, leaves: [] });
});

test('on: the row says how many lessons wait, and opens the leaves', async () => {
  await show(true);
  expect(within(screen.getByTestId('more-main')).getByText('5')).toBeTruthy();
  const label = `${M.title}${t.common.listSeparator}5 حلقات تحتاج قرارًا`;
  await fireEvent.press(screen.getByRole('button', { name: label }));
  expect(router.push).toHaveBeenCalledWith('/more/leave-lessons');
});

test('nothing waits, or no answer: the row stays without a number', async () => {
  mockApi.answer('GET', PATH, { server_now: '2027-01-16T08:00:00.000Z', left: 0, leaves: [] });
  await show(true);
  expect(screen.getByRole('button', { name: M.title })).toBeTruthy();
  await screen.unmount();
  mockApi.answer('GET', PATH, Promise.reject(new TypeError('Network request failed')));
  await show(true);
  expect(screen.getByRole('button', { name: M.title })).toBeTruthy();
});

test('off: no row, no divider for it and no request', async () => {
  await show(false);
  expect(row()).toBeNull();
  expect(asked()).toHaveLength(0);
  const group = screen.getByTestId('more-main');
  expect(rulesIn(group)).toBe(rowsIn(group) - 1);
});

test('on, for somebody who decides no lessons: no row and no request', async () => {
  await show(true, (key) => key !== 'lessons.write');
  expect(row()).toBeNull();
  expect(asked()).toHaveLength(0);
});
