import en from '@ab/shared/i18n/en.json';
import { screen, within } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerDeals,
  deal,
  DEAL,
  dealBoardOf,
  dealClient,
} from '@/inbox/leads/pipeline/testing/deal-test-kit';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const LONG = 'Package for two brothers with weekly revision and tajweed ab';

test('English, left to right: the deal view and a 60-character card from en.json', async () => {
  expect(t).toEqual(en);
  expect(I18nManager.isRTL).toBe(false);
  expect(LONG).toHaveLength(60);
  answerDeals(mockApi, dealBoardOf([deal(1).titled(LONG).named(LONG).build()]));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  const card = await screen.findByTestId(`deal-card-${DEAL(1)}`);
  expect(screen.getByText(en.crm.pipeline.customNote)).toBeTruthy();
  expect(screen.getByRole('button', { name: en.crm.pipeline.deals.new })).toBeTruthy();
  expect(within(card).getAllByText(LONG)).toHaveLength(2);
  const move = en.crm.pipeline.card.moveSpoken.replace('{name}', LONG);
  expect(within(card).getByRole('button', { name: move })).toBeTruthy();
});
