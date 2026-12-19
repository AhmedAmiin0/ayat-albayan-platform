import { ApiError } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { palette, t } from '@ab/mobile-kit';
import { aTeamPerson } from '@ab/shared/testing';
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
  teamOf,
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
  await show();
  expect(await screen.findByText(t.crm.inbox.status.pending)).toBeTruthy();
  expect(screen.getByText(t.crm.inbox.tabs.unassigned)).toBeTruthy();
  await waitFor(() => expect(writesTo('/viewing')).toHaveLength(1));
  expect(writesTo('/read')).toHaveLength(1);
});

test('in the background it says «viewing» but marks nothing read', async () => {
  appIs('background');
  await show();
  await waitFor(() => expect(writesTo('/viewing')).toHaveLength(1));
  expect(writesTo('/read')).toEqual([]);
});

test('«{name} يشاهد هذه المحادثة الآن» for a colleague; the lead owner is shown apart', async () => {
  answerCrm(mockApi, { state: stateOf({ assignee: HIND, viewers: [HIND], lead_owner: HIND }) });
  await show();
  const viewing = await screen.findByText(t.crm.inbox.viewing.replace('{name}', 'هند'));
  expect(viewing.props.accessibilityLiveRegion).toBe('polite');
  expect(viewing).toHaveStyle({ color: palette.light.lapis });
  expect(screen.getByText(A.assignedTo.replace('{name}', 'هند'))).toBeTruthy();
  expect(screen.getByText(t.crm.inbox.screen.leadOwner.replace('{name}', 'هند'))).toBeTruthy();
});

test('claim: POST claim', async () => {
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: A.claim }));
  await waitFor(() => expect(writesTo('/claim')).toHaveLength(1));
});

test('claim lost (409): the chat is read again and names who took it', async () => {
  mockApi.onWrite(async ({ path }) => {
    if (!path.endsWith('/claim')) return undefined;
    answerCrm(mockApi, { state: stateOf({ assignee: HIND }) });
    mockApi.onWrite(async () => undefined);
    throw new ApiError(409, { code: 'conversation_already_assigned' });
  });
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: A.claim }));
  const taken = t.crm.inbox.screen.claimTaken.replace('{name}', 'هند');
  expect(await screen.findByText(taken)).toBeTruthy();
  expect(screen.queryByRole('button', { name: A.claim })).toBeNull();
});

test('assign: «من يتولى المحادثة» picks a colleague; «بلا إسناد» hands it back', async () => {
  answerCrm(mockApi, {
    team: teamOf({ people: [aTeamPerson().as(HIND).withOpen(2).build()], unassigned: 1 }),
  });
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: A.assignTitle }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'هند 2' }));
  await waitFor(() => expect(writesTo('/assign')[0]?.body).toEqual({ profile_id: HIND.id }));
});

test('close and snooze while open; snooze is a preset from the server’s clock', async () => {
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: A.close }));
  await waitFor(() => expect(writesTo('/status')[0]?.body).toEqual({ action: 'close' }));
  await fireEvent.press(screen.getByRole('button', { name: A.snooze }));
  await fireEvent.press(
    await screen.findByRole('button', { name: t.crm.inbox.screen.snooze.hour }),
  );
  await waitFor(() => expect(writesTo('/status')).toHaveLength(2));
  expect(writesTo('/status')[1]?.body).toMatchObject({
    action: 'snooze',
    until: expect.any(String),
  });
});

test('a closed chat offers «إعادة فتح» only', async () => {
  answerCrm(mockApi, { state: stateOf({ status: 'closed' }) });
  await show();
  await fireEvent.press(await screen.findByRole('button', { name: A.reopen }));
  await waitFor(() => expect(writesTo('/status')[0]?.body).toEqual({ action: 'reopen' }));
  expect(screen.queryByRole('button', { name: A.close })).toBeNull();
  expect(screen.queryByRole('button', { name: A.snooze })).toBeNull();
});

test('preview as sales: read only, asked `as`, no write at all (no viewing or read)', async () => {
  crmScope.getState().setPreview('sales');
  await show();
  const banner = t.crm.inbox.screen.previewBanner.replace('{role}', t.crm.inbox.screen.roles.sales);
  expect(await screen.findByText(banner)).toBeTruthy();
  for (const name of [A.claim, A.assignTitle, A.close, A.snooze]) {
    expect(screen.queryByRole('button', { name })).toBeNull();
  }
  expect(crmRequests(mockApi).some((r) => r.path === `${ONE}?as=sales`)).toBe(true);
  expect(mockApi.writes()).toEqual([]);
});
