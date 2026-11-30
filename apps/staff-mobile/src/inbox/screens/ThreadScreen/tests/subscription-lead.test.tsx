import type { ThreadPeople, ThreadView } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import { leadOnly } from '@/inbox/subscription/people-fixtures';
import { detail, PHONE, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: {
    back: jest.fn(),
    canGoBack: () => true,
    replace: jest.fn(),
    push: (h: unknown) => mockPush(h),
  },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const s = t.inbox.subscription;

async function open(people: ThreadPeople, row: ThreadView) {
  mockApi.onRead(() => detail([], { thread: row, people }));
  await renderWithQuery(<ThreadScreen />);
}

beforeEach(() => {
  mockApi.reset('read');
  mockPush.mockReset();
});

test('a lost lead: «غير مشترك» but no «اشترك» (as the web); a converted one: no badge, «اشترك» stays', async () => {
  await open({ ...leadOnly, lead: { id: uid('a1'), status: 'lost' } }, thread);
  expect(await screen.findByText(s.badge.none)).toBeTruthy();
  expect(screen.queryByRole('button', { name: s.subscribe })).toBeNull();
  await open(
    { ...leadOnly, lead: { id: uid('a1'), status: 'converted' } },
    { ...thread, lead_status: 'converted' },
  );
  expect(await screen.findByRole('button', { name: s.subscribe })).toBeTruthy();
  expect(screen.queryByText(s.badge.none)).toBeNull();
  expect(screen.queryByText(s.badge.subscribed)).toBeNull();
});

test('a lead with no guardian yet: «غير مشترك», and «اشترك» opens the booking wizard', async () => {
  await open(leadOnly, thread);
  expect(await screen.findByText(s.badge.none)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: s.subscribe }));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/inbox/book',
    params: { leadId: uid('a1'), phone: PHONE, mode: 'subscribe', name: 'هدى سالم' },
  });
});

test('a teacher’s chat, or a thread saved before `people` existed: no subscription panel', async () => {
  const teacher = { ...thread, lead_id: null, lead_status: null, teacher_id: uid('t1') };
  await open({ guardian: null, lead: null, students: [] }, teacher);
  expect(await screen.findByText(t.inbox.empty)).toBeTruthy();
  expect(screen.queryByText(s.badge.none)).toBeNull();

  const before = { thread, messages: [], has_more: false, lessons: [] };
  mockApi.onRead(() => before);
  // The strict parse refuses that answer now, so the old page can only come from the saved cache.
  const client = createTestQueryClient();
  client.setQueryData(threadKey(PHONE), { pages: [before], pageParams: [undefined] });
  await renderWithQuery(<ThreadScreen />, client);
  expect((await screen.findAllByText(t.inbox.empty)).length).toBeGreaterThan(0);
  expect(screen.queryByRole('button', { name: s.subscribe })).toBeNull();
});
