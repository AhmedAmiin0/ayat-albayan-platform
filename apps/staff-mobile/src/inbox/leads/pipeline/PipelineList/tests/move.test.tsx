import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt as PipelineList } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answer,
  answerPipeline,
  boardOf,
  cardIn,
  LEAD,
  pipelineClient,
} from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;
const S = t.enums.leadStatus;
const card = cardIn('contacted', [
  answer('lost', { kind: 'confirm', reason: 'lost' }),
  answer('trial_done', { kind: 'refused', reason: 'not_from_here' }),
  answer('converted', { kind: 'action', reason: 'subscribe', opens: 'chat' }),
]);

async function openSheet(board = boardOf([card]), role: 'admin' | 'sales' = 'admin') {
  answerPipeline(mockApi, board);
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient({ role }));
  const name = P.card.moveSpoken.replace('{name}', 'أم سارة');
  await fireEvent.press(await screen.findByRole('button', { name }));
  return screen.getByTestId('pipeline-move-sheet');
}
const moves = () => mockApi.writes().filter((w) => w.path.endsWith('/move'));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('a free stage moves at once and says so', async () => {
  const sheet = await openSheet();
  mockApi.onWrite(async () => ({ stage: 'no_reply', moved: true }));
  await fireEvent.press(
    within(sheet).getByRole('button', { name: `${S.no_reply}: ${S.no_reply}` }),
  );
  await waitFor(() =>
    expect(moves().map((w) => w.body)).toEqual([
      { from: 'contacted', to: 'no_reply', confirmed: false },
    ]),
  );
  expect(await screen.findByText(`نُقل \u2066أم سارة\u2069 إلى «${S.no_reply}».`)).toBeTruthy();
});

test('a closed stage and the current one are plain rows with their reason', async () => {
  const sheet = await openSheet();
  const done = within(sheet).getByTestId('pipeline-stage-trial_done');
  expect(within(done).queryByRole('button')).toBeNull();
  expect(within(done).getByText(P.reasons.not_from_here)).toBeTruthy();
  expect(
    within(within(sheet).getByTestId('pipeline-stage-contacted')).getByText(P.move.current),
  ).toBeTruthy();
});

test('an action this build cannot open is a plain row, not a dead button', async () => {
  const later = cardIn('contacted', [
    answer('converted', { kind: 'action', reason: 'subscribe', opens: null }),
  ]);
  const sheet = await openSheet(boardOf([later]));
  const row = within(sheet).getByTestId('pipeline-stage-converted');
  expect(within(row).queryByRole('button')).toBeNull();
});

test('a confirm replaces the stages in the same sheet, then sends confirmed', async () => {
  const sheet = await openSheet();
  await fireEvent.press(within(sheet).getByRole('button', { name: `${S.lost}: ${S.lost}` }));
  expect(within(sheet).getByText(P.reasons.lost)).toBeTruthy();
  expect(within(sheet).queryByTestId('pipeline-stage-new')).toBeNull();
  mockApi.onWrite(async () => ({ stage: 'lost', moved: true }));
  await fireEvent.press(within(sheet).getByRole('button', { name: P.move.confirm }));
  await waitFor(() =>
    expect(moves()[0]?.body).toEqual({ from: 'contacted', to: 'lost', confirmed: true }),
  );
});

test('an action closes the sheet first, then opens its route', async () => {
  jest.useFakeTimers();
  const sheet = await openSheet();
  const what = within(sheet).getByText(P.move.chatSubscribe);
  expect(what).toBeTruthy();
  await fireEvent.press(
    within(sheet).getByRole('button', { name: `${S.converted}: ${P.move.openChat}` }),
  );
  expect(router.push).not.toHaveBeenCalled();
  expect(screen.queryByText(P.move.chatSubscribe)).toBeNull();
  await act(() => jest.advanceTimersByTimeAsync(400));
  expect(router.push).toHaveBeenCalledWith('/inbox/thread/%2B966598917071');
  jest.useRealTimers();
});

test.each([
  [
    '409 stage_changed',
    new ApiError(409, { code: 'stage_changed', stage: 'lost' }),
    P.errors.stage_changed.replace('{stage}', S.lost),
  ],
  ['404', new ApiError(404, { code: 'lead_not_found' }), P.errors.gone],
  ['404 without a body', new ApiError(404, null), P.errors.gone],
  ['offline', new TypeError('Network request failed'), P.errors.failed],
])('%s: the notice says why', async (_label, error, words) => {
  const sheet = await openSheet();
  mockApi.onWrite(async () => {
    throw error;
  });
  await fireEvent.press(
    within(sheet).getByRole('button', { name: `${S.no_reply}: ${S.no_reply}` }),
  );
  expect(await screen.findByText(words)).toBeTruthy();
});

test('409 needs_confirm shows the confirmation it skipped', async () => {
  const sheet = await openSheet(boardOf([cardIn('contacted')]));
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'needs_confirm', reason: 'follow_up' });
  });
  await fireEvent.press(
    within(sheet).getByRole('button', { name: `${S.no_reply}: ${S.no_reply}` }),
  );
  const reopened = await screen.findByTestId('pipeline-move-sheet');
  expect(within(reopened).getByRole('button', { name: P.move.confirm })).toBeTruthy();
});

test('a locked card: one sentence and no stages', async () => {
  const locked = { ...card, locked: 'other_owner' as const };
  const sheet = await openSheet(boardOf([locked]), 'sales');
  expect(within(sheet).getByText(P.locked.other_owner)).toBeTruthy();
  expect(within(sheet).queryByTestId('pipeline-stage-new')).toBeNull();
});

test('without pipeline.move: no move button on the card', async () => {
  answerPipeline(mockApi, boardOf([card], { can_move: false }));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  await screen.findByTestId(`pipeline-card-${LEAD(1)}`);
  expect(screen.queryByRole('button', { name: /نقل/ })).toBeNull();
});
