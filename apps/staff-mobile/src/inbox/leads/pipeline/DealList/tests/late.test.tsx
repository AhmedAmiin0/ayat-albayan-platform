import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerDeals,
  CONTACT,
  deal,
  dealBoardOf,
  dealClient,
  SECOND,
} from '@/inbox/leads/pipeline/testing/deal-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

// A pick closes its sheet at once and a new-deal sheet may close while it saves: an answer that
// comes after is still said, and never touches another sheet.

const P = t.crm.pipeline;
const D = P.deals;
const later: { settle?: (answer: unknown) => void; fail?: (e: unknown) => void } = {};
const held = () => new Promise((settle, fail) => Object.assign(later, { settle, fail }));

async function moveOf(title: string) {
  const name = P.card.moveSpoken.replace('{name}', title);
  await fireEvent.press(await screen.findByRole('button', { name }));
  const sheet = screen.getByTestId('pipeline-move-sheet');
  await fireEvent.press(within(sheet).getByRole('button', { name: 'عرض السعر: عرض السعر' }));
}

beforeEach(() => mockApi.reset());

test('a failure is said although a second move was sent meanwhile', async () => {
  answerDeals(
    mockApi,
    dealBoardOf([deal(1).titled('أولى').build(), deal(2).titled('ثانية').build()]),
  );
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  mockApi.onWrite(held);
  await moveOf('أولى');
  const first = later.fail;
  mockApi.onWrite(() => new Promise(() => undefined));
  await moveOf('ثانية');
  await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
  await act(async () => first?.(new TypeError('Network request failed')));
  expect(await screen.findByText(P.errors.failed)).toBeTruthy();
});

test.each([
  ['saved', (): void => later.settle?.({ deal_id: CONTACT(1), stage_id: SECOND, moved: false })],
  ['refused', (): void => later.fail?.(new TypeError('Network request failed'))],
  ['refused (409)', (): void => later.fail?.(new ApiError(409, { code: 'stage_missing' }))],
])('a new deal %s after its sheet closed is said', async (outcome, answer) => {
  answerDeals(mockApi, dealBoardOf([]));
  mockApi.answer('GET', '/crm/pipeline/contacts', {
    items: [{ id: CONTACT(1), name: 'عميل تجريبي', phone: null }],
  });
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  await fireEvent.press(await screen.findByRole('button', { name: D.new }));
  const sheet = screen.getByTestId('deal-sheet');
  await fireEvent.press(await within(sheet).findByRole('radio', { name: 'عميل تجريبي' }));
  await fireEvent.changeText(within(sheet).getByLabelText(D.title), 'باقة الأخوين');
  mockApi.onWrite(held);
  await fireEvent.press(within(sheet).getByRole('button', { name: D.save }));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  await fireEvent(sheet, 'dismiss');
  await act(async () => answer());
  const said: Record<string, string> = {
    saved: D.saved.replace('{title}', '\u2068باقة الأخوين\u2069'),
    refused: D.failed,
    'refused (409)': P.errors.stage_missing,
  };
  expect(await screen.findByText(said[outcome] ?? '')).toBeTruthy();
});
