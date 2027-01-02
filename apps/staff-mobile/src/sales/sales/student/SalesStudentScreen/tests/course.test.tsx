import type { SalesCourseView } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t, pathKey } from '@ab/mobile-kit';
import { bookedCourse, courseView } from '@/sales-course/testing/fixtures';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { details } from '@/sales/sales/student/fixtures';
import { SalesStudentScreen } from '@/sales/sales/student/SalesStudentScreen/SalesStudentScreen';
import { mockCall } from '@ab/testing/mock-call';

// Course moves need her own student or sales.renew_any and an existing course.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'st1' }),
}));

const KEYS = ['self.sales', 'self.sales_academy', 'students.change_teacher', 'courses.reschedule'];
const c = t.courseActions;
const RUNNING = courseView({ blocked: 'course_exists', current: bookedCourse() });

interface Show {
  mine: boolean;
  /** GET …/course-card. */
  card?: object;
  extra?: string[];
  course?: SalesCourseView;
}

async function show({ mine, extra = [], course = RUNNING, card }: Show) {
  mockApi.onRead(async ({ path }) => {
    if (card && path.endsWith('/course-card')) return card;
    return path.startsWith('/sales/booking/course') ? course : details({ mine });
  });
  const client = createTestQueryClient({ meFromApi: true });
  client.setQueryDefaults(pathKey('/auth/me'), { staleTime: Infinity });
  client.setQueryData(pathKey('/auth/me'), {
    role: 'sales',
    permissions: [...KEYS, 'subscriptions.stop', ...extra],
  });
  const view = await renderWithQuery(<SalesStudentScreen />, client);
  await screen.findByText(t.sales.student.subscription);
  return view;
}

const calls = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map((call: unknown[]) => String(call[0]));

beforeEach(() => mockApi.reset('read'));

test('her student: the teacher and the times change from here', async () => {
  await show({ mine: true });
  expect(await screen.findByRole('button', { name: c.teacher.action })).toBeTruthy();
  expect(screen.getByRole('button', { name: c.times.action })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.booking.courseDays })).toBeNull();
});

test('a paid package with no course: «أيام الحلقات» opens the wizard, nothing to change', async () => {
  await show({ mine: true, course: courseView() });
  await fireEvent.press(await screen.findByRole('button', { name: t.booking.courseDays }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/inbox/sales-course',
    params: { studentId: 'st1' },
  });
  expect(await screen.findByRole('button', { name: c.stop.action })).toBeTruthy();
  expect(screen.queryByRole('button', { name: c.teacher.action })).toBeNull();
  expect(screen.queryByRole('button', { name: c.times.action })).toBeNull();
});

test('not hers while the rule holds: no move (the API would refuse), the stop stays', async () => {
  await show({ mine: false });
  expect(await screen.findByRole('button', { name: c.stop.action })).toBeTruthy();
  expect(screen.queryByRole('button', { name: c.teacher.action })).toBeNull();
  expect(screen.queryByRole('button', { name: c.times.action })).toBeNull();
  expect(screen.queryByRole('button', { name: t.booking.courseDays })).toBeNull();
  const reads = calls();
  expect(reads.some((p) => p.includes('/course-times') || p.includes('/course-teacher'))).toBe(
    false,
  );
  expect(reads.some((p) => p.startsWith('/sales/booking/course'))).toBe(false);
});

test('not hers, with sales.renew_any: the moves show', async () => {
  await show({ mine: false, extra: ['sales.renew_any'] });
  expect(await screen.findByRole('button', { name: c.teacher.action })).toBeTruthy();
});

describe('course_exists without a course of the package', () => {
  const blocked = courseView({ blocked: 'course_exists' });
  const empty = { subscriptionId: 'sub1', package: null, course: null, upcoming: [] };

  test('every lesson is on another student’s course: nothing of their own to change', async () => {
    const shared = { toBook: 0, courses: [] };
    await show({ mine: true, course: blocked, card: { ...empty, shared } });
    expect(await screen.findByText(t.courseCard.unbooked.zero)).toBeTruthy();
    expect(screen.getByRole('button', { name: c.stop.action })).toBeTruthy();
    expect(screen.queryByRole('button', { name: c.teacher.action })).toBeNull();
    expect(screen.queryByRole('button', { name: c.times.action })).toBeNull();
  });

  test('an imported course, which the card shows: both changes stay', async () => {
    const own = {
      ...{ teacherName: null, days: [], tz: 'Asia/Riyadh', endsOn: '2027-01-30' },
      ...{ lastAt: null, lessonsTotal: 8, unbooked: 0 },
    };
    await show({ mine: true, course: blocked, card: { ...empty, course: own } });
    expect(await screen.findByRole('button', { name: c.teacher.action })).toBeTruthy();
    expect(screen.getByRole('button', { name: c.times.action })).toBeTruthy();
  });
});
