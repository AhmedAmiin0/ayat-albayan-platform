import type { TemplateView, ThreadView } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { detail, inbound, meetReminder, NOW, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => false, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const rating: TemplateView = { ...meetReminder, key: 'lesson_rating', status: 'approved' };
const guardianThread = { ...thread, guardian_id: uid('g1'), lead_id: null, lead_status: null };
const closedThread = {
  ...guardianThread,
  last_inbound_at: '2026-10-01T08:00:00Z',
  session_open: false,
};

function backend(row: ThreadView = guardianThread, templates: TemplateView[] = [rating]) {
  mockApi.onRead(async ({ path: p }) => {
    if (p.startsWith('/auth/me')) return { permissions: ['feedback.write'] };
    if (p.startsWith('/messaging/templates')) return templates;
    return p.startsWith('/threads') ? detail([inbound], { thread: row }) : { open: true };
  });
}

beforeEach(() => {
  fakeNow(NOW);
  mockApi.reset('read');
});

const R = t.inbox.rating;
const menu = async () => {
  await fireEvent.press(await screen.findByRole('button', { name: t.inbox.chatMenu }));
  return within(screen.getByTestId('thread-menu'));
};

test('closed window: «إرسال تقييم الحلقة» is a header menu item, out of the messages', async () => {
  backend(closedThread);
  await renderWithQuery(<ThreadScreen />);
  await screen.findByText(inbound.body ?? '');
  expect(screen.getByTestId('keyboard-frame')).not.toHaveTextContent(R.send);
  const item = (await menu()).getByRole('button', { name: R.send });
  await screen.findByRole('button', { name: R.send, disabled: false });
  await fireEvent.press(item);
  const sheet = within(await screen.findByTestId('rating-sheet'));
  expect(await sheet.findByRole('button', { name: R.send })).toBeTruthy();
});

test('Meta has not approved the template: the item is disabled with its note', async () => {
  backend(closedThread, [{ ...rating, status: 'pending' }]);
  await renderWithQuery(<ThreadScreen />);
  await screen.findByText(inbound.body ?? '');
  const items = await menu();
  expect(await items.findByText(R.notApproved)).toBeTruthy();
  expect(items.getByRole('button', { name: R.send })).toBeDisabled();
});

test('while the 24 h window is open the item is not there (as on the web)', async () => {
  backend();
  await renderWithQuery(<ThreadScreen />);
  await screen.findByText(inbound.body ?? '');
  expect((await menu()).queryByRole('button', { name: R.send })).toBeNull();
});

test('a lead’s thread (no guardian) does not', async () => {
  backend({ ...thread, last_inbound_at: '2026-10-01T08:00:00Z' });
  await renderWithQuery(<ThreadScreen />);
  await screen.findByText(inbound.body ?? '');
  expect((await menu()).queryByRole('button', { name: R.send })).toBeNull();
});

test('a teacher never sees it: no admin menu, nothing in the chat', async () => {
  backend(closedThread);
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't-1' }}>
      <ThreadScreen />
    </ThreadModeProvider>,
  );
  await screen.findByText(inbound.body ?? '');
  expect(screen.queryByRole('button', { name: t.inbox.chatMenu })).toBeNull();
  expect(screen.queryByRole('button', { name: R.send })).toBeNull();
});
