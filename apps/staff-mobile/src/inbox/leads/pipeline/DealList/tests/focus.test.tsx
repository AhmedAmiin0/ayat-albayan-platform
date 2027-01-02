import { screen, waitFor } from '@testing-library/react-native';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerDeals,
  boardReads,
  deal,
  dealBoardOf,
  dealClient,
} from '@/inbox/leads/pipeline/testing/deal-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));
let mockFocused = true;
jest.mock('@ab/mobile-kit/ui/connecting/use-screen-focus', () => ({
  useScreenFocused: () => mockFocused,
}));

beforeEach(() => {
  mockApi.reset();
  mockFocused = true;
});

test('away from the screen no deal is read; coming back reads again', async () => {
  mockFocused = false;
  answerDeals(mockApi, dealBoardOf([deal(1).build()]));
  const view = await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  expect(boardReads(mockApi)).toEqual([]);
  mockFocused = true;
  // A changed prop, so the compiled (memoised) view draws again with the screen focused.
  await view.rerender(<PipelineAt switcher={false} />);
  await waitFor(() => expect(boardReads(mockApi)).toHaveLength(1));
});

test('a lead read refused with 409 source_changed: the source is read again and said', async () => {
  const config = { ...PUBLIC_SETTING_DEFAULTS, crm_pipeline_enabled: true, custom: {} };
  mockApi.answer('GET', '/settings/public', config);
  mockApi.onRead(async () => {
    throw new ApiError(409, { code: 'source_changed' });
  });
  const client = dealClient({ source: 'lead_status' });
  await renderWithQuery(<PipelineAt switcher={null} />, client);
  expect(await screen.findByText(t.crm.pipeline.errors.source_changed)).toBeTruthy();
  await waitFor(() => expect(mockApi.reads().map((r) => r.path)).toContain('/settings/public'));
});
