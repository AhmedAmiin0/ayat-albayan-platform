import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithQuery } from '@/test/query';
import { LeadsList } from '@/inbox/leads/list/LeadsList/LeadsList';
import { leadsBackend } from '@/inbox/leads/list/leads-fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

// An English run: the native flag is LTR (jest.setup reports RTL, the Arabic default).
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
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

test('an LTR run shows the en.json filter, owner and bulk words', async () => {
  mockApi.onRead(byPath(leadsBackend(['leads.assign'])));
  await renderWithQuery(<LeadsList switcher={null} />);
  expect(await screen.findByText(new RegExp('Owner: Sara|Owner: سارة'))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: en.mobileLeads.filter }));
  expect(screen.getByText(en.mobileLeads.filterTitle)).toBeTruthy();
  // The bulk assignment sits in the sheet under the owners (one compact top).
  expect(screen.getByRole('button', { name: en.sales.assign.assignAll })).toBeTruthy();
  expect(screen.getByRole('radio', { name: en.leads.sort.newest })).toBeTruthy();
});
