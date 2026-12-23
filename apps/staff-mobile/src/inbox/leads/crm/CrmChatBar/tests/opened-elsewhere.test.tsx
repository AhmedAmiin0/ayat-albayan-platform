import { screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmChatBar } from '@/inbox/leads/crm/CrmChatBar';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
  CHAT_ID,
  crmClient,
  crmLookups,
  crmRequests,
  lookedUp,
} from '@/inbox/leads/crm/testing/crm-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const PHONE = '+966598917071';
const REF = `t_${'b'.repeat(43)}`;
const ONE = `/crm/inbox/conversations/${CHAT_ID}`;
const marks = () => mockApi.writes().map((w) => w.path);

type Signed = Parameters<typeof crmClient>[0];
const show = (signed: Signed = {}, thread = PHONE) =>
  renderWithQuery(<CrmChatBar thread={thread} lessons={[]} />, crmClient(signed));

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  answerCrm(mockApi, { linked: CHAT_ID });
});

test.each(['admin', 'sales'] as const)(
  '%s: a chat opened from a search, a push or a link has its bar and its marks',
  async (role) => {
    await show({ role });
    expect(await screen.findByText(t.crm.inbox.status.pending)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.crm.inbox.actions.claim })).toBeTruthy();
    await waitFor(() => expect(marks()).toContain(`${ONE}/viewing`));
    expect(crmLookups(mockApi)).toEqual([`/threads/${encodeURIComponent(PHONE)}/conversation`]);
  },
);

test('a teacher’s chat is looked up by its ref', async () => {
  await show({ role: 'teacher' }, REF);
  expect(await screen.findByTestId('crm-chat-bar')).toBeTruthy();
  expect(crmLookups(mockApi)).toEqual([`/threads/${REF}/conversation`]);
});

test('a chat with no conversation yet: no bar and no crm request', async () => {
  answerCrm(mockApi);
  const client = crmClient();
  await renderWithQuery(<CrmChatBar thread={PHONE} lessons={[]} />, client);
  await waitFor(() => expect(lookedUp(client, PHONE)).toBeTruthy());
  expect(screen.queryByTestId('crm-chat-bar')).toBeNull();
  expect(crmRequests(mockApi)).toEqual([]);
});

test.each<[string, Signed]>([
  ['the switch off', { on: false }],
  ['no inbox.read', { keys: [] }],
])('%s: the chat is not looked up', async (_why, signed) => {
  await show(signed);
  expect(screen.queryByTestId('crm-chat-bar')).toBeNull();
  expect(crmLookups(mockApi)).toEqual([]);
});

test('a preview looks nothing up', async () => {
  crmScope.getState().setPreview('sales');
  await show();
  expect(screen.queryByTestId('crm-chat-bar')).toBeNull();
  expect(crmLookups(mockApi)).toEqual([]);
});
