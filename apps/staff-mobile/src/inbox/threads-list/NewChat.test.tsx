import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { renderWithQuery } from '@/test/query';
import { NewChatSheet } from './NewChatSheet';
import { InboxHeaderActions } from './InboxHeaderActions';
import { message, plainReminder, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ phone: '+966501234567' }),
}));

const OPENER = {
  ...plainReminder,
  key: 'follow_up_slots',
  params: ['student_name'],
  body_ar: 'السلام عليكم، موعد {{1}}',
};
const EMPTY = {
  thread: null,
  messages: [],
  has_more: false,
  lessons: [],
  people: { guardian: null, lead: null, students: [] },
};

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

// New chat is a floating circle in the bottom corner, not at the top.
test('«محادثة جديدة» is a named 56pt round button in the bottom inline-end corner; it opens the same sheet', async () => {
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <NewChatSheet />
    </TreeBaseProvider>,
  );
  const trigger = screen.getByRole('button', { name: t.inbox.newChat.title });
  expect(trigger).toHaveStyle({
    position: 'absolute',
    end: 0,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
  });
  expect(screen.queryByText(t.inbox.newChat.title)).toBeNull();
  await fireEvent.press(trigger);
  expect(screen.getByLabelText(t.inbox.newChat.phone)).toBeTruthy();
  expect(screen.getByRole('header', { name: t.inbox.newChat.title })).toBeTruthy();
});

test('the header keeps only the sales bell: no «محادثة جديدة» up there', async () => {
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <InboxHeaderActions base="/sales" admin />
    </TreeBaseProvider>,
  );
  expect(screen.queryByRole('button', { name: t.inbox.newChat.title })).toBeNull();
});

// Owner report 2026-10-12 («it is not able to start the conversation»): the same path as the web.
test('«محادثة جديدة»: a bad number is refused in words; a local Saudi number is read as E.164', async () => {
  mockApi.onRead(() => ({ ...EMPTY, messages: [message({ id: uid('m1') })] }));
  await renderWithQuery(<NewChatSheet />);
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.newChat.title }));
  const box = screen.getByLabelText(t.inbox.newChat.phone);
  await fireEvent.changeText(box, 'abc');
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.newChat.next }));
  expect(screen.getByRole('alert').props.children).toBe(t.common.phoneErrors.not_a_number);
  expect(mockApi.reads()).toHaveLength(0);
  await fireEvent.changeText(box, '0501234567');
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.newChat.next }));
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({ method: 'GET', path: '/threads/%2B966501234567' }),
  );
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/inbox/thread/%2B966501234567'));
});

function newNumber() {
  mockApi.onRead(async ({ path }) => {
    if (path === '/messaging/templates') return [OPENER];
    if (path === '/messages/gate') return { open: true, reason: null, queued: 0 };
    return EMPTY;
  });
}

// A new chat opens with the allowed templates.
test('a number with no message yet opens on its templates by itself; the send queues the one picked', async () => {
  newNumber();
  mockApi.onWrite(() => new Promise(() => undefined));
  await renderWithQuery(<ThreadScreen />);
  expect(await screen.findByText(t.inbox.newChat.firstTemplate)).toBeTruthy();
  expect(screen.queryByLabelText(t.crm.inbox.composer.placeholder)).toBeNull();
  await fireEvent.press(await screen.findByText(t.templates.names.follow_up_slots));
  await fireEvent.changeText(
    screen.getByLabelText(t.inbox.composer.paramNames.student_name),
    'سهيلة',
  );
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.send }));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/threads/%2B966501234567/template',
    body: {
      key: 'follow_up_slots',
      params: { '1': 'سهيلة' },
      clientRequestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    },
  });
});

test('closed, the templates stay closed; «أرسل قالبًا» opens them again', async () => {
  newNumber();
  await renderWithQuery(<ThreadScreen />);
  expect(await screen.findByText(t.templates.names.follow_up_slots)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  expect(screen.queryByText(t.templates.names.follow_up_slots)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.sendTemplate }));
  expect(await screen.findByText(t.templates.names.follow_up_slots)).toBeTruthy();
});
