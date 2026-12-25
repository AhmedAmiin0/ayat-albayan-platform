import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';
import { locale, palette, t } from '@ab/mobile-kit';
import en from '@ab/shared/i18n/en.json';
import { MyPapersScreen } from '@/account/staff';
import { identityPaper, myPapers, RESIDENCE } from '@/account/staff/testing/papers.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

// An English run: the native flag is LTR (jest.setup reports RTL, the Arabic default).
jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
}));

const ARABIC = /[\u0600-\u06ff]/;

/** All that is drawn, words and colours; the pull-to-refresh element refers to itself. */
const drawn = () =>
  JSON.stringify(screen.toJSON(), (key, value) => (key === 'refreshControl' ? null : value));

async function show() {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled: true });
  mockApi.answer('GET', '/hr/me/papers', myPapers([identityPaper()], [RESIDENCE.id]));
  await renderWithQuery(<MyPapersScreen home="/more/account" />, client);
  await fireEvent.press(await screen.findByRole('button', { name: en.hr.phone.papers.add }));
}

beforeEach(() => mockApi.reset());

test('English, left to right: every word and every kind’s name, no Arabic left', async () => {
  expect(locale).toBe('en');
  expect(t).toEqual(en);
  await show();
  expect(screen.getAllByText('Identity document').length).toBeGreaterThan(0);
  expect(drawn()).not.toMatch(ARABIC);
});

test('dark: the page and its rows take the dark colours', async () => {
  jest.mocked(useColorScheme).mockReturnValue('dark');
  await show();
  expect(drawn()).toContain(palette.dark.ink);
  expect(drawn()).not.toContain(palette.light.ink);
});
