import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { pressEnabled } from '@/sales-course/testing/course-test-utils';
import { maryam, noAvailability } from '@/booking/testing/fixtures';
import { ApiError, t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { NOW } from '@/sales-course/change/change-test-setup';
import { CourseActionsSection } from './CourseActionsSection';
import { BASE, serve, SUB } from './fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.courseActions;
const PATH = `${BASE}/course-teacher/change`;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(NOW);
  mockApi.onRead(byPath(serve()));
  mockApi.onWrite(async ({ method: _m, path }) =>
    path === `${PATH}/check`
      ? { conflicts: [], remaining: 5, endsOn: '2026-10-29' }
      : {
          subscriptionId: SUB,
          ruleIds: ['9a1b2c3d-0000-4000-8000-000000000001'],
          endsOn: '2026-10-29',
        },
  );
});
afterEach(() => jest.useRealTimers());

const openTeacher = async () => {
  await renderWithQuery(<CourseActionsSection studentId="s1" subscriptionId={SUB} />);
  await fireEvent.press(await screen.findByRole('button', { name: c.teacher.action }));
};

test('the current teacher is named, never offered; same days go straight to the review', async () => {
  await openTeacher();
  expect(await screen.findByText(`${c.teacher.current}: ${maryam.display_name_ar}`)).toBeTruthy();
  expect(screen.queryByRole('button', { name: maryam.display_name_ar })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: noAvailability.display_name_ar }));
  await fireEvent.press(screen.getByRole('button', { name: c.teacher.keepDays }));
  const teacherId = noAvailability.id;
  const check = expect.objectContaining({ subscriptionId: SUB, teacherId, byday: [0, 4] });
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'POST', path: `${PATH}/check`, body: check }),
  );
  // The review names the new teacher.
  const named = c.teacher.reviewNew.replace('{name}', noAvailability.display_name_ar);
  expect(screen.getByText(named)).toBeTruthy();
  await pressEnabled(t.booking.courseChange.submit);
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: PATH,
      body: expect.objectContaining({ teacherId, clientRequestId: expect.any(String) }),
    }),
  );
  expect(await screen.findByText(t.booking.courseChange.done)).toBeTruthy();
  expect(screen.getByText(named)).toBeTruthy();
});

test('a girl with a man teacher: only women are offered, and the sheet says why (R-OPEN)', async () => {
  const girl = { girl_list: 'women_only' };
  const man = { ...maryam, ...girl, gender: 'male', current_man: true };
  mockApi.onRead(async ({ path }) =>
    path.startsWith(`${BASE}/course-teacher/teachers`)
      ? [man, { ...noAvailability, ...girl }]
      : serve()(path),
  );
  await openTeacher();
  expect(await screen.findByText(`${c.teacher.current}: ${maryam.display_name_ar}`)).toBeTruthy();
  expect(screen.getByText(t.genderRule.listNote)).toBeTruthy();
  expect(screen.getByRole('button', { name: noAvailability.display_name_ar })).toBeTruthy();
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'gender_rule' });
  });
  await fireEvent.press(screen.getByRole('button', { name: noAvailability.display_name_ar }));
  await fireEvent.press(screen.getByRole('button', { name: c.teacher.keepDays }));
  expect(await screen.findByText(t.genderRule.refused)).toBeTruthy();
});

test('a course that cannot be read says why', async () => {
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith(PATH)) throw new ApiError(404, { code: 'subscription_not_found' });
    return serve()(path);
  });
  await openTeacher();
  expect(await screen.findByText(c.errors.subscription_not_found)).toBeTruthy();
});
