import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { noAvailability } from '@/booking/testing/fixtures';
import { NOW } from '@/sales-course/change/change-test-setup';
import { BASE, serve, SUB } from '@/students/course-actions/fixtures';
import { listReads, taughtByMan } from '@/students/list/testing/girls-server';
import { openStudents } from '@/students/list/testing/open-students';
import { page } from '@/students/shared/test-data';
import { fakeNow } from '@/test/fake-now';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.genderRule;
const c = t.courseActions;
const GIRL = taughtByMan({ id: 's1', code: 'AB-0183' });
const act = { name: W.chooseWomanFor.replace('{name}', GIRL.name) };
let waiting = [GIRL];

/** The page with her change of teacher open; a code refuses the read of her course. */
async function open(code?: string) {
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/students?')) return { ...page(waiting), girls_with_man: waiting.length };
    if (code && path.startsWith(`${BASE}/course-teacher/change`)) throw new ApiError(409, { code });
    return serve()(path);
  });
  const path = await openStudents('/students?woman=needed');
  await fireEvent.press(await screen.findByRole('button', act));
  return path;
}

beforeEach(() => {
  mockApi.reset();
  waiting = [GIRL];
  fakeNow(NOW);
});
afterEach(() => jest.useRealTimers());

test('a woman is chosen: the girls are read again, and she has left the list', async () => {
  const change = { subscriptionId: SUB, ruleIds: [SUB], endsOn: '2026-10-29' };
  mockApi.onWrite(async ({ path }) =>
    path.endsWith('/check') ? { conflicts: [], remaining: 5, endsOn: '2026-10-29' } : change,
  );
  await open();
  const woman = { name: noAvailability.display_name_ar };
  await fireEvent.press(await screen.findByRole('button', woman));
  await fireEvent.press(screen.getByRole('button', { name: c.teacher.keepDays }));
  const submit = () => screen.getByRole('button', { name: t.booking.courseChange.submit });
  await waitFor(() => expect(submit().props.accessibilityState?.disabled).toBeFalsy());
  const before = listReads(mockApi).length;
  waiting = [];
  await fireEvent.press(submit());
  expect(await screen.findByText(t.booking.courseChange.done)).toBeTruthy();
  await waitFor(() => expect(listReads(mockApi).length).toBeGreaterThan(before));
  await waitFor(() => expect(screen.queryByText(GIRL.name)).toBeNull());
});

test('the sheet says whose teacher it is', async () => {
  await open();
  expect(await screen.findByText(`${GIRL.name} · AB-0183`)).toBeTruthy();
});

test.each(['course_finished', 'course_not_found', 'subscription_not_found'] as const)(
  '%s leads on to her file, where the teacher is chosen',
  async (code) => {
    const path = await open(code);
    expect(await screen.findByText(c.errors[code])).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: W.openFile }));
    expect(path()).toBe('/students/s1');
  },
);

test('any other failure offers no way that does not help', async () => {
  await open('not_your_student');
  expect(await screen.findByText(c.errors.generic)).toBeTruthy();
  expect(screen.queryByRole('button', { name: W.openFile })).toBeNull();
});
