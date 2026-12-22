import { fireEvent, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { aConversationRow } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmInboxList } from '@/inbox/leads/crm/CrmInboxList';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import { inboxDensity } from '@/inbox/threads-list/density';
import {
  answerCrm,
  CHAT_ID,
  crmClient,
  ME,
  pageOf,
  SERVER_NOW,
} from '@/inbox/leads/crm/testing/crm-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const HIND = { id: 'b1000000-0000-4000-8000-0000000000b1', name: 'هند' };
const A = t.crm.inbox.actions;
const W = t.crm.inbox.channel.whatsapp;
const row = () => within(screen.getByTestId('chat-row'));

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  inboxDensity.getState().setCompact(false);
});

test('a row: the last message, channel, owner, status and the viewer’s own unread count', async () => {
  const chat = aConversationRow().assignedTo(HIND).unread(3).previewing('متى الحلقة؟').build();
  answerCrm(mockApi, { page: pageOf([chat]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await screen.findByTestId('chat-row');
  expect(row().getByText('أم سارة')).toBeTruthy();
  expect(row().getByTestId('crm-row-preview')).toHaveTextContent('متى الحلقة؟');
  expect(row().getByText(`${W} · ${A.assignedTo.replace('{name}', 'هند')}`)).toBeTruthy();
  expect(row().getByText(t.crm.inbox.status.pending)).toBeTruthy();
  expect(row().getByText('3')).toBeTruthy();
});

test('mine reads «مسندة إليكِ»; unassigned «غير مسندة»; a closed chat says so', async () => {
  const mine = aConversationRow().assignedTo({ id: ME, name: 'أنا' }).withStatus('closed');
  answerCrm(mockApi, { page: pageOf([mine.build()]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await screen.findByTestId('chat-row');
  expect(row().getByText(`${W} · ${A.assignedToMe}`)).toBeTruthy();
  expect(row().getByText(t.crm.inbox.status.closed)).toBeTruthy();
});

test('a file with no caption says what it was, never an empty line', async () => {
  const file = aConversationRow().previewing(null).lastMessage({ last_media_mime: 'image/jpeg' });
  answerCrm(mockApi, { page: pageOf([file.build()]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await screen.findByTestId('chat-row');
  expect(row().getByTestId('crm-row-preview')).toHaveTextContent(t.inbox.media.image);
  expect(row().getByTestId('crm-row-meta')).toBeTruthy();
});

test('the compact list: 56pt rows, the preview and meta lines hidden, the status kept', async () => {
  inboxDensity.getState().setCompact(true);
  answerCrm(mockApi, { page: pageOf([aConversationRow().build()]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  expect(await screen.findByTestId('chat-row')).toHaveStyle({ minHeight: 56 });
  expect(screen.queryByTestId('crm-row-meta')).toBeNull();
  expect(screen.queryByTestId('crm-row-preview')).toBeNull();
  expect(row().getByText(t.crm.inbox.status.pending)).toBeTruthy();
});

test('a teacher’s row: no number and no owner, ever', async () => {
  const ref = `t_${'a'.repeat(43)}`;
  const chat = aConversationRow().withThread(ref).named(null).assignedTo(HIND).build();
  answerCrm(mockApi, { page: pageOf([chat]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'teacher' }));
  await screen.findByTestId('chat-row');
  expect(row().getByText(t.crm.inbox.screen.hiddenNumber)).toBeTruthy();
  expect(row().getByTestId('crm-row-meta')).toHaveTextContent(W);
  expect(screen.queryByText(/هند/)).toBeNull();
  expect(screen.queryByText(/\+966/)).toBeNull();
});

test('a tap opens today’s chat by row.thread and keeps its conversation for the chat', async () => {
  answerCrm(mockApi, { page: pageOf([aConversationRow().build()]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await fireEvent.press(await screen.findByTestId('chat-row'));
  expect(router.push).toHaveBeenCalledWith('/inbox/thread/%2B966598917071');
  expect(crmScope.getState().opened['+966598917071']).toEqual({
    id: CHAT_ID,
    serverNow: SERVER_NOW,
  });
});
