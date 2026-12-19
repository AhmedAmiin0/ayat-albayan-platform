import en from '@ab/shared/i18n/en.json';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { CrmSectionsScreen } from '@/ops/settings/CrmSectionsScreen';
import { aCrmSectionsView, mockApi, PATH } from './crm-sections.testing';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: () => true } }));

test('English: the sections come from en.json', async () => {
  expect(t).toEqual(en);
  mockApi.answer('GET', PATH, aCrmSectionsView(['ai']));
  await renderWithQuery(<CrmSectionsScreen />);
  expect(await screen.findByText('1 of 10 sections on')).toBeTruthy();
  expect(screen.getByText('Communication sections')).toBeTruthy();
  expect(screen.getAllByText('Not connected')).toHaveLength(2);
});
