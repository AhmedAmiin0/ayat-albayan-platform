import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { pressEnabled } from '@/sales-course/testing/course-test-utils';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { fakeNow } from '@/test/fake-now';
import { seedFullAccess } from '@/test/staff-me';
import { changeBody, changeSundayToMonday, NOW } from '@/sales-course/testing/change-test-setup';
import { CourseActionsSection } from './CourseActionsSection';
import { BASE, serve, SUB } from './fixtures';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.courseActions;
const PATH = `${BASE}/course-times/change`;
const CLASH = { kind: 'teacher_busy', startsAt: changeBody.startsAt, endsAt: changeBody.startsAt };

const answer = (conflicts: unknown[]) => async (_m: string, path: string) =>
  path === `${PATH}/check`
    ? { conflicts, remaining: 5, endsOn: '2026-10-29' }
    : {
        subscriptionId: SUB,
        ruleIds: ['9a1b2c3d-0000-4000-8000-000000000001'],
        endsOn: '2026-10-29',
      };

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(NOW);
  mockApi.onRead(byPath(serve()));
  mockApi.onWrite(bySend(answer([])));
});
afterEach(() => jest.useRealTimers());

const openTimes = async (role: 'admin' | 'sales' = 'admin') => {
  const client = createTestQueryClient();
  seedFullAccess(client, role);
  await renderWithQuery(<CourseActionsSection studentId="s1" subscriptionId={SUB} />, client);
  await fireEvent.press(await screen.findByRole('button', { name: c.times.action }));
  await screen.findByTestId('lesson-date-0');
};

test('new days: the check and the save go to the profile route, the course count kept', async () => {
  await openTimes();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: `${PATH}?subscriptionId=${SUB}` });
  await changeSundayToMonday();
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `${PATH}/check`,
      body: expect.objectContaining(changeBody),
    }),
  );
  await pressEnabled(t.booking.courseChange.submit);
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: PATH,
      body: { ...changeBody, clientRequestId: expect.any(String) },
    }),
  );
  expect(await screen.findByText(t.booking.courseChange.done)).toBeTruthy();
});

test('the admin may save over a clash with a reason (override.reason)', async () => {
  mockApi.onWrite(bySend(answer([CLASH])));
  await openTimes();
  await changeSundayToMonday();
  const reason = await screen.findByLabelText(c.overrideReason);
  const save = screen.getByRole('button', { name: t.booking.courseChange.submit });
  expect(save.props.accessibilityState?.disabled).toBe(true);
  await fireEvent.changeText(reason, ' موافقة الأسرة ');
  await pressEnabled(t.booking.courseChange.submit);
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: PATH,
      body: expect.objectContaining({ override: { reason: 'موافقة الأسرة' } }),
    }),
  );
});

test('sales never overrides: no reason field, the save stays disabled', async () => {
  mockApi.onWrite(bySend(answer([CLASH])));
  await openTimes('sales');
  await changeSundayToMonday();
  await screen.findByRole('button', { name: t.booking.courseChange.submit });
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `${PATH}/check`,
      body: expect.anything(),
    }),
  );
  expect(screen.queryByLabelText(c.overrideReason)).toBeNull();
  const save = screen.getByRole('button', { name: t.booking.courseChange.submit });
  expect(save.props.accessibilityState?.disabled).toBe(true);
});
