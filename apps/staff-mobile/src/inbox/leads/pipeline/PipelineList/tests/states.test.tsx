import { crmPipelineKeys } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt as PipelineList } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerPipeline,
  boardOf,
  cardIn,
  pipelineClient,
  pipelineRequests,
} from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test.each(['admin', 'sales'] as const)('switch off (%s): no pipeline read at all', async (role) => {
  answerPipeline(mockApi, boardOf([]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient({ on: false, role }));
  expect(screen.getByRole('header', { name: P.title })).toBeTruthy();
  expect(pipelineRequests(mockApi)).toEqual([]);
});

test('without pipeline.read: no pipeline read', async () => {
  answerPipeline(mockApi, boardOf([]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient({ keys: ['inbox.read'] }));
  expect(pipelineRequests(mockApi)).toEqual([]);
});

test('a failed first read: the words and a retry, no list', async () => {
  mockApi.onRead(async () => {
    throw new TypeError('Network request failed');
  });
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  expect(await screen.findByText(P.states.failed)).toBeTruthy();
  expect(screen.queryByTestId('pipeline-list')).toBeNull();
});

test('opens on the first stage that has a card, the chips counted', async () => {
  answerPipeline(mockApi, boardOf([cardIn('no_reply')]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  expect(
    await screen.findByTestId('pipeline-card-e1000000-0000-4000-8000-000000000001'),
  ).toBeTruthy();
  const chip = screen.getByRole('tab', { name: new RegExp(t.enums.leadStatus.no_reply) });
  expect(chip.props.accessibilityState).toMatchObject({ selected: true });
  expect(chip).toHaveTextContent(`${t.enums.leadStatus.no_reply} 1`);
});

test('an empty stage says so', async () => {
  answerPipeline(mockApi, boardOf([cardIn('no_reply')]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  await screen.findByTestId('pipeline-list');
  await fireEvent.press(screen.getByRole('tab', { name: new RegExp(t.enums.leadStatus.lost) }));
  expect(await screen.findByText(P.states.empty)).toBeTruthy();
});

test('an empty «عملائي»: the words and «عرض الكل», which reads everyone', async () => {
  answerPipeline(mockApi, boardOf([], { owner: 'mine' }));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient({ role: 'sales' }));
  expect(await screen.findByText(P.states.emptyMine)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: P.states.showAll }));
  await waitFor(() =>
    expect(pipelineRequests(mockApi).map((r) => r.path)).toContain('/crm/pipeline?owner=all'),
  );
});

test('a saved list that could not be read again says how old it is', async () => {
  const board = boardOf([cardIn('new')]);
  const client = pipelineClient();
  client.setQueryData(crmPipelineKeys.board(undefined), board);
  const page = { stage: 'new', count: 1, items: board.stages[0]?.cards ?? [], next_cursor: null };
  const list = crmPipelineKeys.list({ stage: 'new', owner: 'all' });
  client.setQueryData(list, {
    pages: [{ ...page, server_now: board.server_now }],
    pageParams: [undefined],
  });
  mockApi.onRead(async () => {
    throw new TypeError('Network request failed');
  });
  await renderWithQuery(<PipelineList switcher={null} />, client);
  expect(await screen.findByText(/آخر تحديث/)).toBeTruthy();
  expect(screen.getByTestId('pipeline-card-e1000000-0000-4000-8000-000000000001')).toBeTruthy();
});

test('no owner filter and no initial while nobody can assign', async () => {
  answerPipeline(mockApi, boardOf([cardIn('new')], { owners_shown: false }));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  await screen.findByTestId('pipeline-list');
  expect(screen.queryByText(/المسؤول:/)).toBeNull();
  expect(screen.queryByLabelText(P.owner.none)).toBeNull();
});
