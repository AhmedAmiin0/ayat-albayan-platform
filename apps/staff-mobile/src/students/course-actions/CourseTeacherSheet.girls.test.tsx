import { screen, waitFor } from '@testing-library/react-native';
import type { ProfileCourseView } from '@ab/shared';
import { maryam, noAvailability } from '@/booking/testing/fixtures';
import { omar } from '@/booking/testing/girls';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { NOW } from '@/sales-course/change/change-test-setup';
import { CourseMoveSheet } from './CourseMoveSheet';
import { serve } from './fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.courseActions.teacher;
const W = t.genderRule;
const girls = { girl_list: 'women_only' } as const;
const hers = { ...girls, current_man: true };
const teacherReads = () =>
  mockApi
    .reads()
    .map((r) => r.path)
    .filter((path) => path.endsWith('/course-teacher/teachers'));

/** The course of `maryam` (the fixture's teacher) and the teachers it can move to. */
function answer(
  teachers: readonly object[] | Promise<never>,
  made: ProfileCourseView['girl_list'] = null,
) {
  mockApi.onRead(async ({ path }) => {
    if (path.endsWith('/course-teacher/teachers')) return teachers;
    const view = await serve()(path.replace('/students/s2', '/students/s1'));
    return path.includes('/course-teacher/change')
      ? Object.assign({}, view, { girl_list: made })
      : view;
  });
}
const open = (studentId = 's1', client = createTestQueryClient()) =>
  renderWithQuery(
    <CourseMoveSheet sub={{ studentId }} kind="teacher" onClose={jest.fn()} onDone={jest.fn()} />,
    client,
  );

beforeEach(() => {
  mockApi.reset();
  fakeNow(NOW);
});
afterEach(() => jest.useRealTimers());

test('a girl whose man is the only one left: the decided words, once (R-OPEN-03)', async () => {
  answer([{ ...maryam, ...hers, gender: 'male' }], 'women_only');
  await open();
  expect(await screen.findAllByText(W.nobody)).toHaveLength(1);
  expect(screen.queryByText(c.noTeachers)).toBeNull();
  expect(screen.queryByText(W.listNote)).toBeNull();
});

test('nobody at all, not even her own teacher: the decided words too', async () => {
  answer([], 'women_only');
  await open();
  expect(await screen.findAllByText(W.nobody)).toHaveLength(1);
});

test('a student whom anybody may teach reads the ordinary words, once', async () => {
  answer([maryam]);
  await open();
  expect(await screen.findAllByText(c.noTeachers)).toHaveLength(1);
  expect(screen.queryByText(W.nobody)).toBeNull();
});

test('another man who teaches her today is marked, a woman is not', async () => {
  answer([maryam, { ...omar, ...hers }, { ...noAvailability, ...girls }], 'women_only');
  await open();
  const marked = `${omar.display_name_ar} · ${W.hers}`;
  expect(await screen.findByRole('button', { name: marked })).toBeTruthy();
  expect(screen.getByRole('button', { name: noAvailability.display_name_ar })).toBeTruthy();
});

test('a second student is asked for by herself, with nothing of the first one', async () => {
  const client = createTestQueryClient();
  answer([maryam, noAvailability]);
  const first = await open('s1', client);
  await screen.findByRole('button', { name: noAvailability.display_name_ar });
  await first.unmount();
  answer(new Promise(() => undefined), 'women_only');
  await open('s2', client);
  await waitFor(() =>
    expect(teacherReads()).toEqual([
      '/students/s1/course-teacher/teachers',
      '/students/s2/course-teacher/teachers',
    ]),
  );
  expect(screen.getByText(t.common.loading)).toBeTruthy();
  expect(screen.queryByRole('button', { name: noAvailability.display_name_ar })).toBeNull();
});
