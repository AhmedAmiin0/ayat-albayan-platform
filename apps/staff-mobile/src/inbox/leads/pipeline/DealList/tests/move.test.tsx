import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { AccessibilityInfo } from 'react-native';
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
  FIRST,
  SECOND,
  SERVER_NOW,
} from '@/inbox/leads/pipeline/testing/deal-test-kit';
import { boardOf } from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;
const TITLE = 'باقة الأخوين';
const fill = (text: string, v: Record<string, string>) =>
  Object.entries(v).reduce((out, [k, val]) => out.replace(`{${k}}`, val), text);

async function openSheet() {
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  const name = P.card.moveSpoken.replace('{name}', TITLE);
  await fireEvent.press(await screen.findByRole('button', { name }));
  return screen.getByTestId('pipeline-move-sheet');
}
const pickSecond = (sheet: ReturnType<typeof screen.getByTestId>) =>
  fireEvent.press(within(sheet).getByRole('button', { name: 'عرض السعر: عرض السعر' }));
const moves = () => mockApi.writes().filter((w) => w.path.endsWith('/move'));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('the same move sheet: every stage of the pipeline, the current one plain text', async () => {
  const sheet = await openSheet();
  expect(
    within(sheet).getByText(fill(P.deals.moveTitle, { title: `\u2068${TITLE}\u2069` })),
  ).toBeTruthy();
  const current = within(sheet).getByTestId(`pipeline-stage-${FIRST}`);
  expect(within(current).queryByRole('button')).toBeNull();
  expect(within(current).getByText(P.move.current)).toBeTruthy();
});

test('a pick moves at once with from and to, closes the sheet and says so', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  mockApi.onWrite(async () => ({ deal_id: DEAL(1), stage_id: SECOND, moved: true }));
  await pickSecond(await openSheet());
  await waitFor(() => expect(moves()[0]?.body).toEqual({ from: FIRST, to: SECOND }));
  expect(moves()[0]?.path).toBe(`/crm/pipeline/deals/${DEAL(1)}/move`);
  const moved = fill(P.deals.moved, {
    title: `\u2068${TITLE}\u2069`,
    stage: '\u2068عرض السعر\u2069',
  });
  expect(await screen.findByText(moved)).toBeTruthy();
  await waitFor(() => expect(announce).toHaveBeenCalledWith(moved));
  expect(screen.queryByTestId('pipeline-move-sheet')).toBeNull();
});

test.each([
  [
    '409 stage_changed',
    new ApiError(409, { code: 'stage_changed', stage: SECOND }),
    fill(P.deals.stageChanged, { stage: '\u2068عرض السعر\u2069' }),
  ],
  ['404', new ApiError(404, { code: 'deal_not_found' }), P.deals.gone],
  ['403', new ApiError(403, { code: 'contacts_required' }), P.errors.contacts_required],
  ['offline', new TypeError('Network request failed'), P.errors.failed],
])('%s: reloads and says why', async (_label, error, words) => {
  const sheet = await openSheet();
  const before = boardReads(mockApi).length;
  mockApi.onWrite(async () => {
    throw error;
  });
  await pickSecond(sheet);
  expect(await screen.findByText(words)).toBeTruthy();
  await waitFor(() => expect(boardReads(mockApi).length).toBeGreaterThan(before));
});

test('409 source_changed: the public config is read again, then the lead view says why', async () => {
  const sheet = await openSheet();
  const config = { ...PUBLIC_SETTING_DEFAULTS, crm_pipeline_enabled: true, custom: {} };
  mockApi.answer('GET', '/settings/public', config);
  mockApi.answer('GET', '/crm/pipeline', boardOf([]));
  const empty = { count: 0, items: [], next_cursor: null, server_now: SERVER_NOW };
  mockApi.onRead(async ({ path }) => ({ ...empty, stage: new URLSearchParams(path).get('stage') }));
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'source_changed' });
  });
  await pickSecond(sheet);
  expect(await screen.findByText(P.errors.source_changed)).toBeTruthy();
  await waitFor(() => expect(mockApi.reads().map((r) => r.path)).toContain('/settings/public'));
  expect(await screen.findByText(P.note)).toBeTruthy();
});
