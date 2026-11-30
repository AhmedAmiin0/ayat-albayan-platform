import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { detail, inbound, NOW, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { t, pathKey } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { fakeNow } from '@/test/fake-now';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';

// The salesperson's tree (base role sales): the shared thread screen in sales mode under /sales.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canDismiss: () => false, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const SALES_ME = {
  role: 'sales',
  permissions: ['inbox.read', 'inbox.send', 'messages.read', 'self.sales', 'self.sales_academy'],
};
const family = {
  ...thread,
  guardian_id: uid('gd1'),
  lead_id: null,
  lead_status: null,
  lead_source: null,
};

async function open(th: typeof thread) {
  const body = detail([inbound], { thread: th });
  const rest = (p: string) => (p === '/auth/me' ? SALES_ME : []);
  mockApi.onRead(async ({ path: p }) => (p.startsWith('/threads') ? body : rest(p)));
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), SALES_ME);
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <ThreadScreen />
    </TreeBaseProvider>,
    client,
  );
  await screen.findByText(th.display_name ?? '');
}

beforeEach(() => {
  jest.clearAllMocks();
  // Two days after the last inbound the 24 h window is closed.
  fakeNow(new Date(NOW.getTime() + 2 * 86_400_000));
});
afterEach(() => jest.useRealTimers());

test('a lead’s chat: «⋮» → «تسجيل طالب جديد» opens the sales wizard inside /sales, no subscription panel', async () => {
  await open(thread);
  for (const word of [
    t.inbox.subscription.subscribe,
    t.inbox.subscription.renew,
    t.inbox.subscription.title,
  ]) {
    expect(screen.queryByText(word)).toBeNull();
  }
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.chatMenu }));
  await fireEvent.press(
    within(screen.getByTestId('thread-menu')).getByRole('button', { name: t.inbox.registerNew }),
  );
  await waitFor(() =>
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/sales/inbox/book' }),
    ),
  );
});

test('a family’s chat: no packages or money, no «إرسال تقييم الحلقة» (feedback.write is not a sales grant)', async () => {
  await open(family);
  expect(screen.queryByText(t.inbox.subscription.title)).toBeNull();
  expect(screen.queryByRole('button', { name: t.inbox.rating.send })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.chatMenu }));
  const menu = within(screen.getByTestId('thread-menu'));
  expect(menu.getByRole('button', { name: t.inbox.copy.phone })).toBeTruthy();
  expect(menu.queryByRole('button', { name: t.inbox.registerNew })).toBeNull();
});

test('«رجوع» with no history returns to the sales chats, never the admin inbox', async () => {
  await open(thread);
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  expect(router.replace).toHaveBeenCalledWith('/sales/inbox');
});
