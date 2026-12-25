import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react-native';
import en from '@ab/shared/i18n/en.json';
import { locale, t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import { candidate, coverList, firstLesson, HUDA } from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

// An English run: the native flag is LTR (jest.setup reports RTL, the Arabic default).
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
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'f8000000-0000-4000-8000-000000000001' }),
}));

const M = en.hr.phone.lessons;
const girl = {
  id: 'f6000000-0000-4000-8000-000000000001',
  name: 'Sara',
  gender: 'female',
} as const;
const boy = { ...girl, id: 'f6000000-0000-4000-8000-000000000002', name: 'Omar' };

test('English, left to right: every sentence, and no Arabic but a name', async () => {
  expect(locale).toBe('en');
  expect(t).toEqual(en);
  const row = firstLesson().of(girl, boy).propose({ name: 'Huda' }).build();
  const teacher = { ...row.lesson.teacher, display_name_en: 'Mahmoud Ali' };
  const items = [candidate({ id: HUDA, name: 'Huda', taught_before: true, over_max: true })];
  mockApi.onRead(({ path }) =>
    path.endsWith('/stand-ins')
      ? { server_now: row.lesson.starts_at, items }
      : coverList({ ...row, lesson: { ...row.lesson, teacher } }),
  );
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  await renderWithQuery(<LeaveScreen />, client);
  expect(await screen.findByText(M.available.one)).toBeTruthy();
  expect(screen.getByText(M.leaveOf.replace('{teacher}', 'Mahmoud Ali'))).toBeTruthy();
  const drawn = JSON.stringify(screen.toJSON(), (key, value) =>
    key === 'refreshControl' ? null : value,
  );
  expect(drawn).not.toMatch(/[\u0600-\u06ff]/);
});
