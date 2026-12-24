import { act, fireEvent, screen, within } from '@testing-library/react-native';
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

// A pick closes its sheet at once, so a second card can be open when the first answer arrives.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;
const S = t.enums.leadStatus;
const first = { ...cardIn('contacted'), name: 'first' };
const second = {
  ...cardIn('contacted'),
  lead_id: 'e1000000-0000-4000-8000-0000000000b2',
  name: 'second',
};
const openOf = async (name: string) =>
  fireEvent.press(
    await screen.findByRole('button', { name: P.card.moveSpoken.replace('{name}', name) }),
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

const title = P.move.title.replace('{name}', 'second');

/** The first card sent to no_reply, then the second card's sheet opened while it waits. */
async function sentThenOpened() {
  const answer = Promise.withResolvers<unknown>();
  mockApi.onWrite(() => answer.promise);
  answerPipeline(mockApi, boardOf([first, second]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  await openOf('first');
  await fireEvent.press(
    within(screen.getByTestId('pipeline-move-sheet')).getByRole('button', {
      name: `${S.no_reply}: ${S.no_reply}`,
    }),
  );
  await openOf('second');
  expect(screen.getByText(title)).toBeTruthy();
  return answer;
}

test("a move that lands leaves another card's sheet open", async () => {
  const answer = await sentThenOpened();
  await act(async () => answer.resolve({ stage: 'no_reply', moved: true }));
  expect(await screen.findByText(/first.*«/)).toBeTruthy();
  expect(screen.getByText(title)).toBeTruthy();
});

test("a confirmation that cannot be asked over another card's sheet is said", async () => {
  const answer = await sentThenOpened();
  const body = { code: 'needs_confirm', reason: 'lost', at: null };
  await act(async () => answer.reject(new ApiError(409, body)));
  expect(await screen.findByText(P.reasons.lost)).toBeTruthy();
  expect(screen.getByText(title)).toBeTruthy();
});

/** Both cards sent, each to no_reply; each answer is held until the test settles it. */
async function bothSent() {
  const answers = [Promise.withResolvers<unknown>(), Promise.withResolvers<unknown>()];
  const queue = [...answers];
  mockApi.onWrite(() => queue.shift()?.promise ?? Promise.reject(new Error('no answer')));
  answerPipeline(mockApi, boardOf([first, second]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  for (const name of ['first', 'second']) {
    await openOf(name);
    const sheet = screen.getByTestId('pipeline-move-sheet');
    const stage = { name: `${S.no_reply}: ${S.no_reply}` };
    await fireEvent.press(within(sheet).getByRole('button', stage));
  }
  return answers;
}

test('the first answer is said although a second move was sent meanwhile', async () => {
  const [a] = await bothSent();
  await act(async () => a?.resolve({ stage: 'no_reply', moved: true }));
  expect(await screen.findByText(/first.*«/)).toBeTruthy();
});

test('a refusal of the first move is said although a second move was sent', async () => {
  const [a] = await bothSent();
  const body = { code: 'move_refused', reason: 'not_from_here', at: null };
  await act(async () => a?.reject(new ApiError(409, body)));
  expect(await screen.findByText(P.reasons.not_from_here)).toBeTruthy();
});
