import type { ThreadView } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { InboxScreen } from '@/inbox/screens/InboxScreen/InboxScreen';
import { thread, uid } from '@/inbox/shared/thread-fixtures';
import { mockCall } from '@ab/testing/mock-call';
import { routeParams } from '@/inbox/leads/crm/contacts/testing/route-params';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest
    .requireActual('@/inbox/leads/crm/contacts/testing/route-params')
    .screenRouterMock({ push: (mockHref: string) => mockPush(mockHref) }),
}));
beforeEach(() => {
  routeParams().params = {};
});

// Invented sample threads: a guardian asking to move a lesson, a teacher, and a failed send.
const guardian: ThreadView = {
  ...thread,
  phone_e164: '+966552147731',
  display_name: 'أم إيمان',
  last_direction: 'inbound',
  last_body: 'ممكن نأجل حلقة بكرة؟',
  unread_count: 1,
  lead_id: null,
  lead_status: null,
  lead_source: null,
  guardian_id: uid('g1'),
  guardian_name: 'أم إيمان',
};
const teacher: ThreadView = {
  ...thread,
  phone_e164: '+201066000001',
  display_name: 'أ. فاطمة',
  last_direction: 'inbound',
  last_body: 'هتأخر عشر دقايق',
  lead_id: null,
  lead_status: null,
  lead_source: null,
  teacher_id: uid('t1'),
  teacher_name: 'أ. فاطمة',
};
const failedSend: ThreadView = {
  ...thread,
  phone_e164: '+966552147732',
  display_name: 'أم نور',
  last_status: 'failed',
};

const threadsPage = (items: ThreadView[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 25,
});

beforeEach(() => {
  mockApi.reset('read');
  mockPush.mockReset();
});

test('the tab opens on every WhatsApp thread: a guardian and a teacher are reachable, not only by push', async () => {
  mockApi.onRead(() => threadsPage([guardian, teacher, failedSend]));
  await renderWithQuery(<InboxScreen />);
  expect(await screen.findByText('أم إيمان')).toBeTruthy();
  expect(screen.getByRole('header', { name: t.nav.conversations })).toBeTruthy();
  expect(screen.getByText('ممكن نأجل حلقة بكرة؟')).toBeTruthy();
  expect(screen.getByText('هتأخر عشر دقايق')).toBeTruthy();
  expect(screen.getByText('أ. فاطمة')).toBeTruthy();
  expect(screen.getByLabelText(t.inbox.unread.one)).toBeTruthy();
  expect(screen.getByText(t.enums.messageStatus.failed)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({ method: 'GET', path: '/threads?page=1&pageSize=25' }),
  );

  await fireEvent.press(screen.getByRole('button', { name: /أم إيمان/ }));
  expect(mockPush).toHaveBeenCalledWith(`/inbox/thread/${encodeURIComponent('+966552147731')}`);
});

test('unread and search go to the API', async () => {
  mockApi.onRead(() => threadsPage([guardian]));
  await renderWithQuery(<InboxScreen />);
  await screen.findByText('أم إيمان');
  await fireEvent.press(screen.getByRole('tab', { name: t.inbox.filterUnread }));
  await waitFor(() =>
    expect(mockApi.reads().at(-1)).toEqual(
      expect.objectContaining({
        method: 'GET',
        path: '/threads?unread=true&page=1&pageSize=25',
      }),
    ),
  );
  const field = screen.getByLabelText(t.inbox.searchPlaceholder);
  await fireEvent.changeText(field, '0552');
  await fireEvent(field, 'submitEditing');
  await waitFor(() =>
    expect(mockApi.reads()).toContainEqual(
      expect.objectContaining({
        method: 'GET',
        path: '/threads?search=0552&unread=true&page=1&pageSize=25',
      }),
    ),
  );
});
