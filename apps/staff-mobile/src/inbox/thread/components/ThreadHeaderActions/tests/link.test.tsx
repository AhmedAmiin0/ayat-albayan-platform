import type { ThreadView } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { TreeBaseProvider, type TreeBase } from '@/core/nav/tree-base';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { answer } from '@/inbox/lists/lib/list-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { detail, inbound, PHONE, thread, uid } from '@/inbox/shared/thread-fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

// Needs leads.link_family, on a lead's chat with no family.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const CHAT = ['inbox.read', 'inbox.send', 'messages.read'];
const salesMe = (extra: string[]) => ({
  role: 'sales',
  permissions: [...CHAT, 'self.sales', ...extra],
});
// The picker searches with the registration check: both keys.
const LINK = ['leads.link_family', 'students.check_registration'];
const adminMe = { role: 'admin', permissions: [...CHAT, ...LINK] };
const action = () =>
  within(screen.getByTestId('thread-menu')).queryByRole('button', {
    name: t.inbox.linkFamily.action,
  });

async function openMenu({
  me,
  th = thread,
  base = '',
}: {
  me: unknown;
  th?: ThreadView;
  base?: TreeBase;
}) {
  mockApi.onRead(byPath(answer({ me, threads: () => detail([inbound], { thread: th }) })));
  await renderWithQuery(
    <TreeBaseProvider value={base}>
      <ThreadScreen />
    </TreeBaseProvider>,
    createTestQueryClient({ meFromApi: true }),
  );
  await screen.findByText(inbound.body ?? '');
  await fireEvent.press(
    within(screen.getByTestId('chat-header')).getByRole('button', { name: t.inbox.chatMenu }),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test('the sales tree: a lead chat opens the picker for this number and lead, under /sales', async () => {
  await openMenu({ me: salesMe(LINK), base: '/sales' });
  await fireEvent.press(await screen.findByRole('button', { name: t.inbox.linkFamily.action }));
  await waitFor(() =>
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/sales/inbox/link-family',
      params: { phone: PHONE, leadId: uid('a1') },
    }),
  );
});

test('the admin tree, and a converted or lost lead with no family still offers it', async () => {
  await openMenu({ me: adminMe, th: { ...thread, lead_status: 'converted' } });
  await fireEvent.press(await screen.findByRole('button', { name: t.inbox.linkFamily.action }));
  await waitFor(() =>
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/inbox/link-family',
      params: { phone: PHONE, leadId: uid('a1') },
    }),
  );
});

test('hidden without leads.link_family (a salesperson by default)', async () => {
  await openMenu({ me: salesMe(['students.check_registration']), base: '/sales' });
  expect(await screen.findByRole('button', { name: t.registrationCheck.action })).toBeTruthy();
  expect(action()).toBeNull();
});

test('hidden without students.check_registration (the picker could not search)', async () => {
  await openMenu({ me: { role: 'admin', permissions: [...CHAT, 'leads.link_family'] } });
  expect(await screen.findByRole('button', { name: t.inbox.copy.phone })).toBeTruthy();
  expect(action()).toBeNull();
});

test.each<[string, ThreadView]>([
  ['a family chat', { ...thread, guardian_id: uid('g1'), guardian_name: 'أم يوسف' }],
  ['a teacher chat', { ...thread, teacher_id: uid('t1'), teacher_name: 'أ. هدى' }],
  ['a number with no lead', { ...thread, lead_id: null, lead_name: null, lead_status: null }],
])('hidden on %s, even with the key', async (_name, th) => {
  await openMenu({ me: adminMe, th });
  expect(await screen.findByRole('button', { name: t.inbox.copy.phone })).toBeTruthy();
  expect(action()).toBeNull();
});
