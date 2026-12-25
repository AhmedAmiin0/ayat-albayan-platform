import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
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

const REF = 't_0123456789abcdef0123456789abcdef';
const CLAIM = { name: t.crm.inbox.actions.claim };
const teacher = () => crmClient({ role: 'teacher', keys: ['inbox.read', 'inbox.claim'] });
const show = () => renderWithQuery(<CrmChatBar thread={REF} lessons={[]} />, teacher());

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  openFromList(REF);
});

test('a chat a colleague holds: «يتولاها زميل», no name, and no claim that would fail', async () => {
  answerCrm(mockApi, { state: stateOf({ held: true }) });
  await show();
  expect(await screen.findByTestId('crm-owner')).toHaveTextContent('يتولاها زميل');
  expect(screen.queryByRole('button', CLAIM)).toBeNull();
});

test('a chat nobody holds: she may claim it', async () => {
  answerCrm(mockApi, { state: stateOf({ held: false }) });
  await show();
  expect(await screen.findByRole('button', CLAIM)).toBeTruthy();
  expect(screen.queryByTestId('crm-owner')).toBeNull();
});
