import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmChatBar } from '@/inbox/leads/crm/CrmChatBar';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
  CHAT_ID,
  crmClient,
  openFromList,
  stateOf,
} from '@/inbox/leads/crm/testing/crm-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const PHONE = '+966598917071';
const HIND = { id: 'b1000000-0000-4000-8000-0000000000b1', name: 'هند' };
const A = t.crm.inbox.actions;
const statusWrites = () =>
  mockApi.writes().filter((w) => w.path === `/crm/inbox/conversations/${CHAT_ID}/status`);

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  openFromList(PHONE);
  const snoozed = { status: 'snoozed', snoozed_until: '2026-12-19T07:00:00.000Z' } as const;
  answerCrm(mockApi, { state: stateOf({ ...snoozed, assignee: HIND }) });
});

test('a snoozed chat closes from ⋯, as the server allows; no second snooze', async () => {
  await renderWithQuery(<CrmChatBar thread={PHONE} lessons={[]} />, crmClient());
  expect(await screen.findByRole('button', { name: A.reopen })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: A.more }));
  expect(screen.queryByRole('button', { name: A.snooze })).toBeNull();
  await fireEvent.press(await screen.findByRole('button', { name: A.close }));
  await waitFor(() => expect(statusWrites()[0]?.body).toEqual({ action: 'close' }));
});
