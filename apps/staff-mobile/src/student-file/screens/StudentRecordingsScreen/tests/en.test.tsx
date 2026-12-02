import en from '@ab/shared/i18n/en.json';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { recording, recordingsPage } from '@/student-file/testing/fixtures';
import { StudentRecordingsScreen } from '@/student-file/screens/StudentRecordingsScreen/StudentRecordingsScreen';
import { mockCall } from '@ab/testing/mock-call';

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
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ id: 's1' }),
  usePathname: () => '/students/recordings/s1',
}));

test('an English run reads en.json: title, count, English teacher name, status, sizes, actions', async () => {
  expect(t).toEqual(en);
  mockApi.onRead(async ({ path }) => {
    if (path === '/auth/me') return { permissions: ['recordings.read', 'recordings.manage'] };
    if (path.startsWith('/students/s1/recordings')) return recordingsPage([recording()]);
    if (path === '/students/teacher-options') return [];
    return { name: 'Huda' };
  });
  await renderWithQuery(<StudentRecordingsScreen />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByRole('header', { name: 'Lesson recordings · 1' })).toBeTruthy();
  expect(screen.getByText('Teacher: Abrar')).toBeTruthy();
  expect(screen.getByText('Size: 48 MB')).toBeTruthy();
  expect(screen.getAllByText('Ready')).toHaveLength(2); // the state pill and the chip
  expect(screen.getByRole('button', { name: /Play the recording of lesson/ })).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Last 7 days' })).toBeTruthy();
  expect(screen.getByText('Delete recording')).toBeTruthy();
});
