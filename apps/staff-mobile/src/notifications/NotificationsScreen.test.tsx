import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { fullAccessMe } from '@/test/staff-me';
import { NotificationsScreen } from './NotificationsScreen';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn() },
}));
const mockApi = mockCall();
mockApi.onRead((request) => mockApiFetch(request.path));
mockApi.onWrite((request) => mockApiSend(request.method, request.path, request.body));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const B = t.bell.mobile;
const at = '2026-10-12T08:00:00.000Z';
const lead = {
  id: 'n1',
  kind: 'new_message',
  title: 'رسالة جديدة',
  body: 'أم سلمى',
  data: { phone: '+966552147730' },
  created_at: at,
  read_at: null,
};
const student = {
  id: 'n2',
  kind: 'new_student',
  title: 'طالب جديد',
  body: 'يوسف',
  data: { kind: 'new_student', studentId: 's-1', lessonId: 'l1' },
  created_at: at,
  read_at: at,
};
const page = (items: unknown[], unread: number) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 20,
  unread,
});
const me = fullAccessMe('admin');

function serve(list: unknown) {
  mockApiFetch.mockImplementation(async (p: string) => (p === '/auth/me' ? me : list));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApiSend.mockResolvedValue(undefined);
});

test('the list: each row with its title and body, unread ones marked', async () => {
  serve(page([lead, student], 1));
  await renderWithQuery(<NotificationsScreen tree="admin" />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText('رسالة جديدة')).toBeTruthy();
  expect(screen.getByText('يوسف')).toBeTruthy();
  expect(screen.getByRole('header', { name: B.screenTitle })).toBeTruthy();
  expect(screen.getAllByText(B.unread)).toHaveLength(1);
});

test('tapping an unread row marks it read and opens its screen', async () => {
  serve(page([lead, student], 1));
  await renderWithQuery(<NotificationsScreen tree="admin" />, createTestQueryClient({ meFromApi: true }));
  const row = await screen.findByText('رسالة جديدة');
  serve(page([{ ...lead, read_at: at }, student], 0)); // what the refetch after the POST reads
  fireEvent.press(row);
  expect(router.navigate).toHaveBeenCalledWith('/inbox/thread/%2B966552147730');
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', '/me/notifications/read', { ids: ['n1'] }));
  await waitFor(() => expect(screen.queryByText(B.unread)).toBeNull());
});

test('a row of a kind this build does not know: a tap only marks it read', async () => {
  const later = { ...lead, kind: null, title: 'اختبار جديد', body: 'سورة الملك' };
  serve(page([later, student], 1));
  const client = createTestQueryClient({ meFromApi: true });
  await renderWithQuery(<NotificationsScreen tree="admin" />, client);
  expect(await screen.findByText('سورة الملك')).toBeTruthy();
  await fireEvent.press(screen.getByText('اختبار جديد'));
  const read = ['POST', '/me/notifications/read', { ids: ['n1'] }];
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith(...read));
  expect(router.push).not.toHaveBeenCalled();
});

test('a read row opens without asking the API again; the teacher tree routes to her calendar', async () => {
  serve(page([student], 0));
  await renderWithQuery(<NotificationsScreen tree="teacher" />, createTestQueryClient({ meFromApi: true }));
  fireEvent.press(await screen.findByText('طالب جديد'));
  expect(router.push).toHaveBeenCalledWith('/teacher/schedule', { withAnchor: true });
  expect(mockApiSend).not.toHaveBeenCalled();
});

test('«تحديد الكل كمقروء» while any is unread, then it goes', async () => {
  serve(page([lead, student], 3));
  await renderWithQuery(<NotificationsScreen tree="admin" />, createTestQueryClient({ meFromApi: true }));
  const markAll = await screen.findByRole('button', { name: B.markAll });
  serve(page([lead, student].map((n) => ({ ...n, read_at: at })), 0));
  fireEvent.press(markAll);
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', '/me/notifications/read', {}));
  await waitFor(() => expect(screen.queryByRole('button', { name: B.markAll })).toBeNull());
});

test('nothing yet: the empty state and no «mark all»', async () => {
  serve(page([], 0));
  await renderWithQuery(<NotificationsScreen tree="admin" />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(B.empty)).toBeTruthy();
  expect(screen.queryByRole('button', { name: B.markAll })).toBeNull();
});

test('a failed read with nothing cached says so and retries', async () => {
  mockApiFetch.mockImplementation(async (p: string) => {
    if (p === '/auth/me') return me;
    throw new Error('offline');
  });
  await renderWithQuery(<NotificationsScreen tree="admin" />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(B.loadError)).toBeTruthy();
  serve(page([lead], 1));
  fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText('رسالة جديدة')).toBeTruthy();
});

test('the rows sit in the recycling LazyList, each recycled cell matched by its id', async () => {
  serve(page([lead, student], 1));
  await renderWithQuery(<NotificationsScreen tree="admin" />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText('طالب جديد')).toBeTruthy();
  const list = screen.getByTestId('notifications-list');
  // FlatList's VirtualizedList hands its scroll view getItemCount; FlashList does not.
  expect(list.props.getItemCount).toBeUndefined();
  const keyOf = list.props.keyExtractor as (row: { id: string }, i: number) => string;
  expect([lead, student].map((row, i) => keyOf(row, i))).toEqual(['n1', 'n2']);
});
