import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
  CHAT_ID,
  crmClient,
  openFromList,
  stateOf,
} from '@/inbox/leads/crm/testing/crm-test-kit';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { delivered, detail, PHONE, uid } from '@/inbox/shared/thread-fixtures';
import { renderWithQuery } from '@/test/query';
import { saved, unsaved } from './unsaved.data';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const S = t.inbox.saveNumber;
const OURS = delivered.body ?? '';
const CHAT = `/threads/${encodeURIComponent(PHONE)}`;
const OWNER = { id: uid('b1'), name: 'هند' };
/** Assigned: the bar leaves the owner out while a chat waits to be taken. */
const HANDLED = { assignee: { id: uid('b2'), name: 'سارة' } };

/** The chat with the CRM section on; once saved, the API names the person who saved it. */
async function open() {
  answerCrm(mockApi, { state: stateOf(HANDLED) });
  mockApi.answer('GET', CHAT, detail([delivered], { thread: unsaved }));
  mockApi.onWrite(({ path }) => {
    if (path !== `${CHAT}/lead`) return undefined;
    mockApi.answer('GET', CHAT, detail([delivered], { thread: saved }));
    mockApi.answer(
      'GET',
      `/crm/inbox/conversations/${CHAT_ID}`,
      stateOf({ ...HANDLED, lead_owner: OWNER }),
    );
    return { lead_id: uid('a1'), created: true };
  });
  openFromList(PHONE);
  await renderWithQuery(<ThreadScreen />, crmClient({ role: 'sales' }));
  await screen.findByTestId('crm-chat-bar');
  return screen.findByRole('button', { name: S.action });
}

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
});

test('the button stands under the CRM bar and above the messages', async () => {
  await open();
  await screen.findByText(OURS);
  const status = t.crm.inbox.status.pending;
  const order = screen.getAllByText(new RegExp(`${status}|${S.action}|${OURS}`));
  expect(order.map((n) => n.props.children)).toEqual([status, S.action, OURS]);
});

test('after it the bar names the person who owns the lead, with the chat still open', async () => {
  const save = await open();
  const owner = t.crm.inbox.screen.leadOwner.replace('{name}', OWNER.name);
  expect(screen.queryByText(owner, { exact: false })).toBeNull();
  await fireEvent.press(save);
  expect(await screen.findByText(owner, { exact: false })).toBeTruthy();
});
