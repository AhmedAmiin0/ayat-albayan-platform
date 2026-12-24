import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerDeals,
  boardReads,
  deal,
  DEAL,
  dealBoardOf,
  dealClient,
  dealRequests,
  SECOND,
} from '@/inbox/leads/pipeline/testing/deal-test-kit';
import { pipelineRequests } from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;
const fail = (status: number, code: string) => async () => {
  throw new ApiError(status, { code });
};

beforeEach(() => mockApi.reset());

test('custom source: the deals of the first usable pipeline, its note under the title', async () => {
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  expect(await screen.findByTestId(`deal-card-${DEAL(1)}`)).toBeTruthy();
  expect(screen.getByText(P.customNote)).toBeTruthy();
  expect(screen.queryByText(P.note)).toBeNull();
  expect(boardReads(mockApi).map((r) => r.path)).toEqual(['/crm/pipeline/custom']);
});

test('lead statuses: exactly the lead view, no deal read', async () => {
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient({ source: 'lead_status' }));
  expect(await screen.findByText(P.note)).toBeTruthy();
  expect(dealRequests(mockApi).filter((r) => r.path.includes('custom'))).toEqual([]);
  expect(screen.queryByRole('button', { name: P.deals.new })).toBeNull();
});

test.each(['admin', 'sales'] as const)('switch off (%s): nothing is read', async (role) => {
  answerDeals(mockApi, dealBoardOf([]));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient({ on: false, role }));
  expect(pipelineRequests(mockApi)).toEqual([]);
});

test('without contacts.read: the words instead of the list, and no deal read', async () => {
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  const keys = ['pipeline.read', 'pipeline.move', 'inbox.read'];
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient({ keys }));
  expect(await screen.findByText(P.errors.contacts_required)).toBeTruthy();
  expect(pipelineRequests(mockApi)).toEqual([]);
});

test('403 contacts_required: the same words, no list', async () => {
  mockApi.onRead(fail(403, 'contacts_required'));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  expect(await screen.findByText(P.errors.contacts_required)).toBeTruthy();
  expect(screen.queryByTestId('deal-list')).toBeNull();
});

test('no usable pipeline: says so', async () => {
  mockApi.onRead(fail(409, 'pipeline_missing'));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  expect(await screen.findByText(P.deals.noPipeline)).toBeTruthy();
});

test('a failed first read: the words and a retry', async () => {
  mockApi.onRead(async () => {
    throw new TypeError('Network request failed');
  });
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  expect(await screen.findByText(P.states.failed)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobile.retry })).toBeTruthy();
});

test('opens on the first stage with a deal; an empty stage says so', async () => {
  answerDeals(mockApi, dealBoardOf([deal(1).inStage(SECOND).build()]));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  const second = await screen.findByRole('tab', { name: /عرض السعر/ });
  await waitFor(() => expect(second.props.accessibilityState).toMatchObject({ selected: true }));
  expect(second).toHaveTextContent('عرض السعر 1');
  await fireEvent.press(screen.getByRole('tab', { name: /تواصل أول/ }));
  expect(await screen.findByText(P.deals.empty)).toBeTruthy();
});

test('an empty «عملائي»: the words and «عرض الكل», which reads everyone', async () => {
  answerDeals(mockApi, dealBoardOf([], { owner: 'mine' }));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient({ role: 'sales' }));
  expect(await screen.findByText(P.states.emptyMine)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: P.states.showAll }));
  await waitFor(() =>
    expect(boardReads(mockApi).map((r) => r.path)).toContain('/crm/pipeline/custom?owner=all'),
  );
});
