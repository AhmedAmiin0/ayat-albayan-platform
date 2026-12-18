import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { savedProfile } from '@/test/account';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { detail, inbound, minutesAgo, sentText, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { REPLIES } from './testing/fixtures';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

/** The signed-in staff member the composer greets with. */
const ME = savedProfile({ full_name: 'سارة' });

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const student = {
  id: uid('st1'),
  name: 'سلمى',
  code: 'AB-0001',
  teacher_name: null,
  status: 'active' as const,
  subscription: null,
};
const people = { guardian: null, lead: null, students: [student] };

async function open(last = minutesAgo(5), teacher = false) {
  const th = detail([inbound], { thread: { ...thread, last_inbound_at: last }, people });
  mockApiFetch.mockImplementation(async (p: string) =>
    p === '/saved-replies'
      ? REPLIES
      : p === '/me/profile'
        ? ME
        : p === '/messages/gate'
          ? { open: true, reason: null, queued: 0 }
          : th,
  );
  const ui = <ThreadScreen />;
  await renderWithQuery(
    teacher ? (
      <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't1' }}>{ui}</ThreadModeProvider>
    ) : (
      ui
    ),
    createTestQueryClient(),
  );
  await screen.findByText(inbound.body ?? '');
}
const box = () => screen.getByLabelText(t.crm.inbox.composer.placeholder);
const button = () => screen.getByRole('button', { name: t.crm.inbox.composer.quickReplies });
const openReplies = async () => {
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.attach }));
  await fireEvent.press(
    within(screen.getByTestId('attach-sheet')).getByRole('button', { name: t.savedReplies.open }),
  );
};

beforeEach(() => {
  mockApiFetch.mockReset();
  mockApiSend.mockReset();
});

test('the paperclip’s tile opens the sheet; a tap fills the box with the placeholders filled and sends nothing', async () => {
  await open();
  await openReplies();
  await fireEvent.press(await screen.findByRole('button', { name: `${'ترحيب'}` }));
  expect(box().props.value).toBe('السلام عليكم، كيف نخدمك؟');
  await openReplies();
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp('^الأسعار') }));
  expect(box().props.value).toBe(
    'السلام عليكم، كيف نخدمك؟\nأهلًا هدى سالم، معك سارة. تجد الأسعار مرفقة لـسلمى.',
  );
  expect(mockApiSend).not.toHaveBeenCalled();
  expect(screen.getByTestId('saved-reply-chip')).toBeTruthy();
});

test('«/» at the start of the box opens the sheet and is replaced by the pick; mid-text it does not', async () => {
  await open();
  await fireEvent.changeText(box(), 'شكرًا');
  await fireEvent.changeText(box(), 'شكرًا/');
  expect(screen.queryByText(t.savedReplies.tabShared)).toBeNull();
  await fireEvent.changeText(box(), '');
  await fireEvent.changeText(box(), '/');
  await fireEvent.press(await screen.findByRole('button', { name: 'ترحيب' }));
  expect(box().props.value).toBe('السلام عليكم، كيف نخدمك؟');
});

test('tabs and search: «ردودي» shows her own; the search matches the text too', async () => {
  await open();
  await openReplies();
  await screen.findByRole('button', { name: 'ترحيب' });
  expect(screen.queryByRole('button', { name: 'متابعة' })).toBeNull();
  await fireEvent.press(screen.getByRole('tab', { name: t.savedReplies.tabMine }));
  expect(screen.getByRole('button', { name: 'متابعة' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: t.savedReplies.tabShared }));
  await fireEvent.changeText(screen.getByLabelText(t.savedReplies.search), 'نخدمك');
  await waitFor(() => expect(screen.queryByRole('button', { name: /^الأسعار/ })).toBeNull());
  expect(screen.getByRole('button', { name: 'ترحيب' })).toBeTruthy();
});

test('the staged file: removable; «أرسل» sends the text, then stages and sends the file', async () => {
  // A text's answer echoes it (another body would be a replay of a first message).
  const row = (path: string, sent?: { text?: string }) =>
    sentText({
      id: path.endsWith('/file') ? 'c3333333-3333-4333-8333-333333333333' : uid('t1'),
      status: 'queued',
      body: sent?.text ?? null,
    });
  mockApiSend.mockImplementation(async (_m: string, path: string, sent?: { text?: string }) =>
    path.endsWith('/stage') ? { path: 'out/s1/r/x.pdf', filename: 'الأسعار.pdf' } : row(path, sent),
  );
  await open();
  await openReplies();
  await fireEvent.press(await screen.findByRole('button', { name: /^الأسعار/ }));
  const chip = screen.getByTestId('saved-reply-chip');
  await fireEvent.press(
    within(chip).getByRole('button', {
      name: t.savedReplies.stagedRemove.replace('{name}', 'الأسعار.pdf'),
    }),
  );
  expect(screen.queryByTestId('saved-reply-chip')).toBeNull();
  await openReplies();
  await fireEvent.press(await screen.findByRole('button', { name: /^الأسعار/ }));
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.send }));
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledTimes(3));
  const paths = mockApiSend.mock.calls.map((c: unknown[]) => c[1]);
  expect(paths).toEqual([
    '/threads/%2B966552147730/text',
    `/saved-replies/${REPLIES[0]?.id}/stage`,
    '/threads/%2B966552147730/file',
  ]);
  const [stageId, fileBody] = [mockApiSend.mock.calls[1]?.[2], mockApiSend.mock.calls[2]?.[2]];
  expect(fileBody).toEqual({
    clientRequestId: stageId.clientRequestId,
    path: 'out/s1/r/x.pdf',
    filename: 'الأسعار.pdf',
  });
  await waitFor(() => expect(screen.queryByTestId('saved-reply-chip')).toBeNull());
});

test('outside the 24 h window the button is disabled and explains why', async () => {
  await open(minutesAgo(3 * 24 * 60));
  expect(button().props.accessibilityState).toEqual({ disabled: true });
  expect(button().props.accessibilityHint).toBe(t.savedReplies.closedHint);
  await fireEvent.press(button());
  expect(screen.getByText(t.savedReplies.closedHint)).toBeTruthy();
  expect(screen.queryByText(t.savedReplies.tabShared)).toBeNull();
});

test('a teacher never gets quick replies (no paperclip, no button)', async () => {
  await open(minutesAgo(5), true);
  expect(screen.queryByRole('button', { name: t.inbox.composer.attach })).toBeNull();
  expect(screen.queryByRole('button', { name: t.savedReplies.open })).toBeNull();
  expect(screen.queryByRole('button', { name: t.crm.inbox.composer.quickReplies })).toBeNull();
});
