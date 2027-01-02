import { courseKeys } from '@ab/client-core';
import type { LessonView, PlacePreview } from '@ab/schedule';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { jana, lesson, yusuf } from '@/today/testing/fixtures';
import { StudentPlaceActions } from '@/teaching/places/StudentPlaceActions';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockHeld = { list: ['booking.write'] };
jest.mock('@ab/mobile-kit/auth/use-permissions', () => ({
  usePermissions: () => (key: string) => mockHeld.list.includes(key),
}));

const words = t.lessons.place;
const PREVIEW: PlacePreview = {
  ...{ remaining: 4, owner: false, family_told: true },
  package: {
    ...{ lessons_left: 2, lessons_total: 8, starts_on: '2026-10-10', early: false },
    booked: { one: 1, remaining: 1 },
  },
  has_files: { one: false, remaining: false },
};
const LAYAN = {
  ...{ id: 's9', name: 'ليان', code: 'AB-0199', status: 'active', program: 'quran' },
  ...{ tz: 'Asia/Riyadh', created_at: '2026-01-01T00:00:00Z', teacher_name: null },
  ...{ guardian_name: 'أم ليان', guardian_phone: '+966500090099' },
};
const ONE = lesson({ id: 'l1' });
const TWO = lesson({ id: 'l1', students: [yusuf, jana] });
const button = (name: string) => screen.getByRole('button', { name });
const radio = (name: string) => screen.getByRole('radio', { name });

async function open(shown: LessonView, preview = PREVIEW, client = createTestQueryClient()) {
  mockApi.onRead(async ({ path }) =>
    path.includes('/student-places')
      ? preview
      : { items: [LAYAN], total: 1, page: 1, pageSize: 25 },
  );
  await renderWithQuery(<StudentPlaceActions lesson={shown} />, client);
}

async function pickLayan() {
  await fireEvent.press(button(words.add));
  await fireEvent.changeText(screen.getByLabelText(t.booking.searchStudents), 'ليان');
  await fireEvent.press(
    await screen.findByRole('button', { name: `${t.booking.addToLesson} — ليان` }),
  );
  await screen.findByRole('radio', { name: words.counted });
}

beforeEach(() => {
  mockApi.reset();
  mockHeld.list = ['booking.write'];
  jest.useFakeTimers({ now: new Date('2026-10-01T10:00:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('adds a found student to all the remaining lessons and says it was done', async () => {
  await open(ONE);
  await pickLayan();
  expect(radio(words.counted)).toBeChecked();
  await fireEvent.press(radio(t.lessons.scope.rule));
  expect(screen.getByText(/يشمل ذلك 4 حلقات/)).toBeTruthy();
  const short = words.packageShort.replace('{left}', '2').replace('{booked}', '1');
  expect(screen.getByText(short)).toBeTruthy();
  expect(screen.getByText(words.told)).toBeTruthy();
  mockApi.onWrite(async () => ({ lessons: 4, family_told: true }));
  await fireEvent.press(button(words.addSubmit));
  expect(await screen.findByText(words.added)).toBeTruthy();
  expect(mockApi.writes()[0]).toMatchObject({
    path: '/lessons/l1/students',
    body: { studentId: 's9', scope: 'remaining', counted: true, seen: { lessons: 4 } },
  });
  expect(screen.queryByRole('button', { name: words.addSubmit })).toBeNull();
});

test('a free place says nothing of the package; a refusal says why', async () => {
  await open(ONE, { ...PREVIEW, package: null, family_told: false });
  await pickLayan();
  expect(screen.getByText(words.packageNone)).toBeTruthy();
  expect(screen.getByText(words.notTold)).toBeTruthy();
  await fireEvent.press(radio(words.free));
  expect(screen.queryByText(words.packageNone)).toBeNull();
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'course_paused' });
  });
  await fireEvent.press(button(words.addSubmit));
  expect(await screen.findByText(words.error.course_paused)).toBeTruthy();
});

test('takes one of two students off without asking about money', async () => {
  await open(TWO);
  await fireEvent.press(button(words.remove));
  await fireEvent.press(await screen.findByRole('radio', { name: jana.name }));
  await screen.findByText(words.removeNotTold);
  expect(screen.queryByRole('radio', { name: words.counted })).toBeNull();
  mockApi.onWrite(async () => ({ lessons: 1, family_told: false }));
  await fireEvent.press(button(words.removeSubmit));
  await waitFor(() =>
    expect(mockApi.writes()[0]).toMatchObject({
      path: '/lessons/l1/students/remove',
      body: { studentId: 's2', scope: 'one' },
    }),
  );
});

test('only with the right to book, before the start, and never the last student off', async () => {
  await open(ONE);
  expect(button(words.add)).toBeTruthy();
  expect(screen.queryByRole('button', { name: words.remove })).toBeNull();
  mockHeld.list = [];
  await open(TWO);
  expect(screen.queryAllByRole('button', { name: words.remove })).toHaveLength(0);
});

test('the lesson opened from a student’s file and the course card are read again', async () => {
  const client = createTestQueryClient();
  const opened = courseKeys.cardLesson('l1');
  const card = courseKeys.card('s9', 'admin');
  for (const key of [opened, card]) client.setQueryData(key, {});
  await open(ONE, PREVIEW, client);
  await pickLayan();
  mockApi.onWrite(async () => ({ lessons: 1, family_told: true }));
  await fireEvent.press(button(words.addSubmit));
  await screen.findByText(words.added);
  for (const key of [opened, card]) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
});
