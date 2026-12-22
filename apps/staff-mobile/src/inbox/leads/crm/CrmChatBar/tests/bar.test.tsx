import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { palette, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmChatBar } from '@/inbox/leads/crm/CrmChatBar';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
  CHAT_ID,
  crmClient,
  crmRequests,
  openFromList,
  stateOf,
} from '@/inbox/leads/crm/testing/crm-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const PHONE = '+966598917071';
const ONE = `/crm/inbox/conversations/${CHAT_ID}`;
const HIND = { id: 'b1000000-0000-4000-8000-0000000000b1', name: 'هند' };
const A = t.crm.inbox.actions;
const writesTo = (suffix: string) => mockApi.writes().filter((w) => w.path === `${ONE}${suffix}`);
const show = () => renderWithQuery(<CrmChatBar thread={PHONE} lessons={[]} />, crmClient());

const appIs = (state: string) =>
  Object.defineProperty(AppState, 'currentState', { value: state, configurable: true });

beforeEach(() => {
  appIs('active');
  mockApi.reset();
  crmScope.getState().clear();
  openFromList(PHONE);
  answerCrm(mockApi);
});

test('a chat not opened from the gated list: no bar and no crm request', async () => {
  crmScope.getState().clear();
  await show();
  expect(screen.queryByTestId('crm-chat-bar')).toBeNull();
  expect(crmRequests(mockApi)).toEqual([]);
});

test('opening it: the status «بانتظار الرد», the owner, and viewing + read posted once', async () => {
  answerCrm(mockApi, { state: stateOf({ assignee: HIND }) });
  await show();
  expect(await screen.findByText(t.crm.inbox.status.pending)).toBeTruthy();
  expect(screen.getByTestId('crm-owner')).toHaveTextContent(A.assignedTo.replace('{name}', 'هند'));
  await waitFor(() => expect(writesTo('/viewing')).toHaveLength(1));
  expect(writesTo('/read')).toHaveLength(1);
});

test('in the background it says «viewing» but marks nothing read', async () => {
  appIs('background');
  await show();
  await waitFor(() => expect(writesTo('/viewing')).toHaveLength(1));
  expect(writesTo('/read')).toEqual([]);
});

test('a colleague viewing is one small live line; one owner line when both are her', async () => {
  answerCrm(mockApi, { state: stateOf({ assignee: HIND, viewers: [HIND], lead_owner: HIND }) });
  await show();
  const viewing = await screen.findByText(t.crm.inbox.viewing.replace('{name}', 'هند'));
  expect(viewing.props.accessibilityLiveRegion).toBe('polite');
  expect(viewing.props.numberOfLines).toBe(1);
  expect(viewing).toHaveStyle({ color: palette.light.lapis });
  expect(screen.getByTestId('crm-owner')).toHaveTextContent(A.assignedOwner.replace('{name}', 'هند'));
  expect(screen.queryByText(t.crm.inbox.screen.leadOwner.replace('{name}', 'هند'))).toBeNull();
});

test('assignee and lead owner apart: both in the one truncated owner line', async () => {
  const SARA = { id: 'b1000000-0000-4000-8000-0000000000b2', name: 'سارة' };
  answerCrm(mockApi, { state: stateOf({ assignee: HIND, lead_owner: SARA }) });
  await show();
  const owner = await screen.findByTestId('crm-owner');
  const lead = t.crm.inbox.screen.leadOwner.replace('{name}', 'سارة');
  expect(owner).toHaveTextContent(`${A.assignedTo.replace('{name}', 'هند')} · ${lead}`);
  expect(owner.props.numberOfLines).toBe(1);
});

test('one bar row that never wraps nor grows; the sheets sit outside the bar', async () => {
  await show();
  const row = await screen.findByTestId('crm-chat-row');
  expect(row).toHaveStyle({ flexDirection: 'row' });
  expect(row).not.toHaveStyle({ flexWrap: 'wrap' });
  expect(screen.getByTestId('crm-chat-bar')).toHaveStyle({ flexGrow: 0, flexShrink: 0 });
  await fireEvent.press(screen.getByRole('button', { name: A.more }));
  expect(await screen.findByTestId('crm-actions')).toBeTruthy();
  expect(within(screen.getByTestId('crm-chat-bar')).queryByTestId('crm-actions')).toBeNull();
});

test('unassigned with «استلام المحادثة» on the bar: the button says it, so no owner text', async () => {
  await show();
  const claim = await screen.findByRole('button', { name: A.claim });
  expect(claim).toBeTruthy();
  expect(screen.queryByTestId('crm-owner')).toBeNull();
  expect(screen.queryByText(t.crm.inbox.tabs.unassigned)).toBeNull();
});

test('at 360 dp and a large font only the status chip shrinks; the claim and icons stay whole', async () => {
  await show();
  await screen.findByRole('button', { name: A.claim });
  expect(screen.getByTestId('crm-status')).toHaveStyle({ flexShrink: 1 });
  expect(screen.getByTestId('crm-primary')).toHaveStyle({ flexShrink: 0, marginStart: 'auto' });
  expect(screen.getByRole('button', { name: A.more })).not.toHaveStyle({ flexShrink: 1 });
});
