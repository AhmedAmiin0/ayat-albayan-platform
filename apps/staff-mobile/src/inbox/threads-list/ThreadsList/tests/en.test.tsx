import en from '@ab/shared/i18n/en.json';
import type { ThreadView } from '@ab/shared';
import { screen, within } from '@testing-library/react-native';
import { renderWithQuery } from '@/test/query';
import { InboxScreen } from '@/inbox/screens/InboxScreen';
import { thread, uid } from '@/inbox/shared/thread-fixtures';
import { mockCall } from '@ab/testing/mock-call';
import { routeParams } from '@/inbox/leads/crm/contacts/testing/route-params';

// An English run: the native flag is LTR (jest.setup reports RTL, the Arabic default).
jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
const mockApi = mockCall();
mockApi.answer('GET', '/chat-lists', []);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  ...jest
    .requireActual('@/inbox/leads/crm/contacts/testing/route-params')
    .screenRouterMock({ push: jest.fn() }),
}));
beforeEach(() => {
  routeParams().params = {};
});

const teacher: ThreadView = {
  ...thread,
  phone_e164: '+201066000001',
  display_name: 'Fatma',
  teacher_id: uid('t1'),
  lead_source: null,
};

test('an LTR run: no tags on the rows, the unread count and the ring in en.json words', async () => {
  const lead: ThreadView = { ...thread, lead_status: 'interested_no_slot', unread_count: 1 };
  const parent: ThreadView = { ...teacher, display_name: 'Umm Ali', teacher_id: null };
  const items = [
    lead,
    teacher,
    { ...parent, phone_e164: '+201066000002', ring: 'renewal' as const },
  ];
  mockApi.onRead(() => ({ items, total: 3, page: 1, pageSize: 25 }));
  await renderWithQuery(<InboxScreen />);
  await screen.findByText('هدى سالم');

  const row = within(screen.getByRole('button', { name: /هدى سالم/ }));
  expect(row.queryByText(en.enums.leadStatus.interested_no_slot)).toBeNull();
  expect(row.queryByText(en.enums.leadSource.facebook_ad)).toBeNull();
  expect(row.getByLabelText(en.inbox.unread.one)).toBeTruthy();
  expect(screen.queryByText(en.inbox.kind.teacher)).toBeNull();
  const umm = screen.getByRole('button', { name: /Umm Ali/ });
  expect(umm.props.accessibilityHint).toBe(en.inbox.ring.renewal);
});

test('an LTR run: the compact top reads «Chats» on one line, a pill search, one row All · Unread', async () => {
  mockApi.onRead(() => ({ items: [teacher], total: 1, page: 1, pageSize: 25 }));
  await renderWithQuery(<InboxScreen />);
  await screen.findByText('Fatma');
  const title = screen.getByRole('header', { name: en.nav.chats });
  expect(title).toHaveStyle({ fontSize: 20 });
  expect(title.props.numberOfLines).toBe(1);
  expect(screen.getByLabelText(en.inbox.searchPlaceholder)).toHaveStyle({ minHeight: 44 });
  const row = within(screen.getByLabelText(en.inbox.filterRow));
  expect(row.getByRole('tab', { name: en.inbox.filterAll, selected: true })).toBeTruthy();
  expect(row.getByRole('tab', { name: en.inbox.filterUnread })).toBeTruthy();
  expect(screen.getByRole('button', { name: en.inbox.newChat.title })).toBeTruthy();
});
