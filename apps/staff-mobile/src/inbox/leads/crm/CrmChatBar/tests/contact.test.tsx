import { fireEvent, screen, within } from '@testing-library/react-native';
import { formatPhone } from '@ab/core';
import { t } from '@ab/mobile-kit';
import { aNote } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmChatBar } from '@/inbox/leads/crm/CrmChatBar';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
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
const REF = `t_${'b'.repeat(43)}`;
const S = t.crm.inbox.screen;
const sheet = () => within(screen.getByTestId('crm-contact'));

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  answerCrm(mockApi, { notes: [aNote().saying('تفضّل المساء').build()] });
});

async function openContact(thread: string, role: 'admin' | 'teacher') {
  openFromList(thread);
  await renderWithQuery(<CrmChatBar thread={thread} lessons={[]} />, crmClient({ role }));
  await fireEvent.press(await screen.findByRole('button', { name: S.contactTitle }));
}

test('staff: the linked WhatsApp number, the team’s notes and the lessons', async () => {
  await openContact(PHONE, 'admin');
  expect(sheet().getByTestId('crm-identity')).toHaveTextContent(formatPhone(PHONE), {
    exact: false,
  });
  expect(await sheet().findByText(/تفضّل المساء/)).toBeTruthy();
  expect(sheet().getByText(S.noLessons)).toBeTruthy();
});

test('a teacher: «الرقم مخفي للمعلمين», no owner line and no claim or assign', async () => {
  answerCrm(mockApi, { state: stateOf({ assignee: { id: 'x', name: 'هند' } }) });
  await openContact(REF, 'teacher');
  expect(sheet().getByTestId('crm-identity')).toHaveTextContent(S.hiddenNumber, { exact: false });
  expect(screen.queryByText(/\+966/)).toBeNull();
  expect(screen.queryByText(/هند/)).toBeNull();
  expect(screen.queryByRole('button', { name: t.crm.inbox.actions.claim })).toBeNull();
  expect(screen.queryByRole('button', { name: t.crm.inbox.actions.assignTitle })).toBeNull();
});
