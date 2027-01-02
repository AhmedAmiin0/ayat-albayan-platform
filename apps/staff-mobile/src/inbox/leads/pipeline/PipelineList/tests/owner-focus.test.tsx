import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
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
let mockFocused = true;
jest.mock('@ab/mobile-kit/ui/connecting/use-screen-focus', () => ({
  useScreenFocused: () => mockFocused,
}));

const P = t.crm.pipeline;
const boards = () => pipelineRequests(mockApi).filter((r) => !r.path.includes('/cards'));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockFocused = true;
});

test('the owner button names the filter; a pick in the sheet applies at once and closes', async () => {
  answerPipeline(mockApi, boardOf([cardIn('new')], { owner: 'mine' }));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient({ role: 'sales' }));
  const button = await screen.findByRole('button', {
    name: P.owner.button.replace('{value}', P.owner.mine),
  });
  await fireEvent.press(button);
  const sheet = screen.getByTestId('pipeline-owner-sheet');
  expect(within(sheet).getByRole('radio', { name: 'أنا نفسي' })).toBeTruthy();
  await fireEvent.press(within(sheet).getByRole('radio', { name: P.owner.none }));
  await waitFor(() => expect(boards().map((r) => r.path)).toContain('/crm/pipeline?owner=none'));
  expect(screen.queryByTestId('pipeline-owner-sheet')).toBeNull();
});

test('away from the screen nothing is read; coming back reads again', async () => {
  mockFocused = false;
  answerPipeline(mockApi, boardOf([cardIn('new')]));
  const view = await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  expect(pipelineRequests(mockApi)).toEqual([]);
  mockFocused = true;
  // A changed prop, so the compiled (memoised) view draws again with the screen focused.
  await view.rerender(<PipelineList switcher={false} />);
  await waitFor(() => expect(boards()).toHaveLength(1));
});

test('the card buttons are 44 pt targets and speak the lead’s name', async () => {
  answerPipeline(mockApi, boardOf([cardIn('new')]));
  await renderWithQuery(<PipelineList switcher={null} />, pipelineClient());
  const move = await screen.findByRole('button', {
    name: P.card.moveSpoken.replace('{name}', 'أم سارة'),
  });
  const style = StyleSheet.flatten(
    typeof move.props.style === 'function'
      ? move.props.style({ pressed: false })
      : move.props.style,
  );
  expect(style.minHeight).toBeGreaterThanOrEqual(44);
  expect(screen.getByRole('button', { name: P.card.chat })).toBeTruthy();
});
