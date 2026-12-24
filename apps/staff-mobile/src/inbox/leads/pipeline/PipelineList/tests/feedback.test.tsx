import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt as PipelineList } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerPipeline,
  boardOf,
  cardIn,
  pipelineClient,
} from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

// A free pick closes the sheet so the dimmed card shows the wait; the notice then leaves.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;
const S = t.enums.leadStatus;
const MOVED = `نُقل \u2066أم سارة\u2069 إلى «${S.no_reply}».`;

async function pickNoReply() {
  answerPipeline(mockApi, boardOf([cardIn('contacted')]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  const name = P.card.moveSpoken.replace('{name}', 'أم سارة');
  await fireEvent.press(await screen.findByRole('button', { name }));
  const sheet = screen.getByTestId('pipeline-move-sheet');
  await fireEvent.press(
    within(sheet).getByRole('button', { name: `${S.no_reply}: ${S.no_reply}` }),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});
afterEach(() => jest.useRealTimers());

test('a free pick closes the sheet while the server answers', async () => {
  mockApi.onWrite(() => new Promise(() => undefined));
  await pickNoReply();
  await waitFor(() => expect(screen.queryByTestId('pipeline-move-sheet')).toBeNull());
});

test('the move notice leaves after a few seconds', async () => {
  jest.useFakeTimers();
  mockApi.onWrite(async () => ({ stage: 'no_reply', moved: true }));
  await pickNoReply();
  expect(await screen.findByText(MOVED)).toBeTruthy();
  await act(() => jest.advanceTimersByTimeAsync(6_000));
  expect(screen.queryByText(MOVED)).toBeNull();
});

test('the card buttons wrap to a second line rather than run off at large text', async () => {
  answerPipeline(mockApi, boardOf([cardIn('contacted')]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  expect(await screen.findByTestId('pipeline-card-actions')).toHaveStyle({ flexWrap: 'wrap' });
});
