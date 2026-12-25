import en from '@ab/shared/i18n/en.json';
import { screen } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import {
  openRule,
  pick,
  press,
  saves,
  serveValues,
} from '@/ops/values/gender-rule/testing/rule-screen';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, navigate: jest.fn() },
}));

test('in English: the row, the sheet, the question and what is said after saving', async () => {
  expect(t).toEqual(en);
  serveValues(mockApi, { changed: { at: '2026-10-05T10:00:00Z', by: 'Mona' } });
  saves(mockApi, { on: false });
  const sheet = await openRule('Women teachers only');
  expect(sheet.getByRole('header', { name: 'Who teaches the girls?' })).toBeTruthy();
  expect(sheet.getByText(/^Last changed: .*2026.* by Mona$/)).toBeTruthy();
  await pick('Men and women teachers');
  await press('Save');
  expect(await screen.findByRole('header', { name: 'Let men teach girls?' })).toBeTruthy();
  expect(screen.getByText('The rule now: Women teachers only')).toBeTruthy();
  expect(screen.getByText('After saving: Men and women teachers')).toBeTruthy();
  await press('Allow men and women teachers');
  expect(await screen.findByText('«Who teaches the girls?» saved')).toBeTruthy();
});
