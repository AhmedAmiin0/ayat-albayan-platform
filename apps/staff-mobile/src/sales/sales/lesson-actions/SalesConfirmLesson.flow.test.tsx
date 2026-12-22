import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { GRANTABLE_PERMISSIONS, selfPermissionsOf } from '@ab/catalog';
import { ApiError, t, pathKey } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { confirmingQueryClient, renderWithQuery } from '@/test/query';
import { scheduleLesson, teacher } from '@/sales/sales/testing/fixtures';
import { SalesScheduleScreen } from '@/sales/sales/screens/SalesScheduleScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';
// The sheet's chat button reads the student file (DetailsChat tests); here reads answer the day.
jest.mock('@/calendar/details/DetailsChat', () => ({ DetailsChat: () => null }));

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const NOW = new Date('2026-10-01T13:20:00Z');
const OTHERS = scheduleLesson({
  id: 'l3',
  starts_at: '2026-10-01T16:00:00.000Z',
  ends_at: '2026-10-01T16:45:00.000Z',
  status: 'scheduled',
});
const a = t.sales.lessonActions;
const day = (lessons: unknown[]) => async (path: string) =>
  path === '/sales/teachers' ? [teacher()] : { date: '2026-10-01', lessons };

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(byPath(day([OTHERS])));
  mockApi.reset('write');
  fakeNow(NOW);
});
afterEach(() => jest.useRealTimers());

const open = async (client = confirmingQueryClient()) => {
  await renderWithQuery(<SalesScheduleScreen />, client);
  await fireEvent.press(
    await screen.findByRole('button', {
      name: t.lessons.sheet.openRow.replace('{names}', 'يوسف أحمد'),
    }),
  );
  await screen.findByRole('header', { name: 'يوسف أحمد' });
};

test('any scheduled lesson (not hers): «تأكيد الحلقة» beside her move / cancel, then it reads «مؤكدة»', async () => {
  mockApi.onWrite(() => ({
    id: 'a1000000-0000-4000-8000-000000000001',
    starts_at: OTHERS.starts_at,
    status: 'confirmed',
  }));
  await open();
  expect(screen.queryByText(t.lessons.sheet.readOnly)).toBeNull();
  // Move / cancel are any lesson too (docs/16 row 37).
  expect(screen.getByRole('button', { name: a.reschedule })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: a.confirm }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/sales/lessons/l3/confirm',
      body: undefined,
    }),
  );
  expect(await screen.findByText(a.confirmed)).toBeTruthy();
  expect(screen.getByText(t.enums.lessonStatus.confirmed)).toBeTruthy();
  expect(screen.queryByRole('button', { name: a.confirm })).toBeNull();
});

test('a confirmed lesson offers no confirm, only her move / cancel (any lesson)', async () => {
  mockApi.onRead(byPath(day([{ ...OTHERS, status: 'confirmed' }])));
  await open();
  expect(screen.queryByRole('button', { name: a.confirm })).toBeNull();
  expect(screen.getByRole('button', { name: a.cancel })).toBeTruthy();
});

test('an ended lesson offers no confirm, move or cancel: «تصحيح حالة الحلقة» only', async () => {
  mockApi.onRead(
    byPath(
      day([
        { ...OTHERS, starts_at: '2026-10-01T12:00:00.000Z', ends_at: '2026-10-01T12:45:00.000Z' },
      ]),
    ),
  );
  await open();
  for (const name of [a.confirm, a.reschedule, a.cancel])
    expect(screen.queryByRole('button', { name })).toBeNull();
  expect(screen.getByText(t.lessons.correct.outcomeTitle)).toBeTruthy();
});

test('without lessons.confirm the button is not there', async () => {
  const client = confirmingQueryClient({ meFromApi: true });
  client.setQueryDefaults(pathKey('/auth/me'), { staleTime: Infinity });
  client.setQueryData(pathKey('/auth/me'), {
    role: 'sales',
    permissions: [
      ...GRANTABLE_PERMISSIONS.filter((p) => p !== 'lessons.confirm'),
      ...selfPermissionsOf('sales'),
    ],
  });
  await open(client);
  expect(screen.queryByRole('button', { name: a.confirm })).toBeNull();
});

test.each([
  ['lesson_ended', a.confirmEnded],
  ['invalid_transition', a.confirmInvalid],
])("a %s refusal reads in the confirm's words; nothing is shown confirmed", async (code, text) => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code })));
  await open();
  await fireEvent.press(screen.getByRole('button', { name: a.confirm }));
  expect(await screen.findByText(text)).toBeTruthy();
  expect(screen.queryByText(a.confirmed)).toBeNull();
});
