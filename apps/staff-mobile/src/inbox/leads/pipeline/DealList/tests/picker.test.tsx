import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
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
  OTHER_PIPELINE,
  SECOND,
} from '@/inbox/leads/pipeline/testing/deal-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;
const button = P.picker.button.replace('{name}', 'مسار الباقات');

beforeEach(() => mockApi.reset());

test('the pipeline button in the stage row opens the picker; a pick reads that pipeline', async () => {
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient({ role: 'sales' }));
  await fireEvent.press(await screen.findByRole('button', { name: button }));
  const sheet = screen.getByTestId('pipeline-owner-sheet');
  expect(within(sheet).getByText(P.picker.label)).toBeTruthy();
  await fireEvent.press(within(sheet).getByRole('radio', { name: 'مسار المدارس' }));
  await waitFor(() =>
    expect(boardReads(mockApi).map((r) => r.path)).toContain(
      `/crm/pipeline/custom?pipeline=${OTHER_PIPELINE}`,
    ),
  );
  expect(screen.queryByTestId('pipeline-owner-sheet')).toBeNull();
});

test('the same sheet holds the owner filter while someone can assign', async () => {
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  await fireEvent.press(await screen.findByRole('button', { name: button }));
  const sheet = screen.getByTestId('pipeline-owner-sheet');
  await fireEvent.press(within(sheet).getByRole('radio', { name: P.owner.none }));
  await waitFor(() =>
    expect(boardReads(mockApi).map((r) => r.path)).toContain('/crm/pipeline/custom?owner=none'),
  );
});

test('a stage in the params opens on it; an unknown one falls back to the opening stage', async () => {
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  const start = { stage: SECOND };
  await renderWithQuery(<PipelineAt switcher={null} start={start} />, dealClient());
  const second = await screen.findByRole('tab', { name: /عرض السعر/ });
  expect(second.props.accessibilityState).toMatchObject({ selected: true });
  expect(await screen.findByText(P.deals.empty)).toBeTruthy();
});

test('an unknown stage in the params: the first stage with a deal', async () => {
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  const start = { stage: 'nope' };
  await renderWithQuery(<PipelineAt switcher={null} start={start} />, dealClient());
  expect(await screen.findByTestId(`deal-card-${DEAL(1)}`)).toBeTruthy();
});
