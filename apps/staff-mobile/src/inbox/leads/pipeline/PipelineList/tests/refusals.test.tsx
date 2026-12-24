import { fireEvent, screen, within } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt as PipelineList } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerPipeline,
  boardOf,
  cardIn,
  pipelineClient,
} from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

// A 409 is worded from the server's own answer, never from the card read before it.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;
const S = t.enums.leadStatus;

async function pickNoReplyAnd(error: ApiError) {
  answerPipeline(mockApi, boardOf([cardIn('contacted')]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  const name = P.card.moveSpoken.replace('{name}', 'أم سارة');
  await fireEvent.press(await screen.findByRole('button', { name }));
  const sheet = screen.getByTestId('pipeline-move-sheet');
  mockApi.onWrite(async () => {
    throw error;
  });
  await fireEvent.press(
    within(sheet).getByRole('button', { name: `${S.no_reply}: ${S.no_reply}` }),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('409 needs_confirm shows the words of the reason the server sent', async () => {
  await pickNoReplyAnd(new ApiError(409, { code: 'needs_confirm', reason: 'lost' }));
  const sheet = await screen.findByTestId('pipeline-move-sheet');
  expect(within(sheet).getByText(P.reasons.lost)).toBeTruthy();
  expect(within(sheet).getByRole('button', { name: P.move.confirm })).toBeTruthy();
});

test('409 move_refused says the server reason, not the connection line', async () => {
  await pickNoReplyAnd(new ApiError(409, { code: 'move_refused', reason: 'trial_not_held' }));
  expect(await screen.findByText(P.reasons.trial_not_held)).toBeTruthy();
  expect(screen.queryByText(P.errors.failed)).toBeNull();
});

test('403 not_your_lead names the lock the server sent', async () => {
  await pickNoReplyAnd(new ApiError(403, { code: 'not_your_lead', lock: 'no_owner' }));
  expect(await screen.findByText(P.locked.no_owner)).toBeTruthy();
});
