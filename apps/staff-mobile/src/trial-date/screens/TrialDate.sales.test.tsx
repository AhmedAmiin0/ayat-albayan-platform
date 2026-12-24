import { fireEvent, screen } from '@testing-library/react-native';
import { maryam } from '@/booking/testing/fixtures';
import { t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { renderWithQuery } from '@/test/query';
import { historyOf, OLD, STUDENT, trialResult, trialRow } from '@/trial-date/testing/fixtures';
import { TrialDateScreen } from './TrialDateScreen';
import { fakeTrialApi, fakeTrialSend, walkToReview } from '@/trial-date/testing/test-utils';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

// A salesperson, from her family chat (/sales/inbox/trial-date): everything under /sales/booking.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canDismiss: () => false,
    replace: (h: unknown) => mockReplace(h),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({ studentId: '44444444-4444-4444-8444-444444444444', name: 'ريم' }),
}));

// No upcoming trial (the last one was missed): the new date books a new trial lesson.
const history = historyOf([trialRow({ lesson_id: OLD, outcome: 'absent' })]);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(byPath(fakeTrialApi(history, '/sales/booking').fetch));
  mockApi.onWrite(bySend(fakeTrialSend(trialResult({ moved_from_id: null }))));
});

test('sales: /sales/booking reads and posts, «ستُحجز حلقة تجريبية جديدة», back to her chats', async () => {
  const { client } = await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <TrialDateScreen />
    </TreeBaseProvider>,
  );
  await screen.findByText(t.trialDate.count.one);
  const page = ['sales', 'students', STUDENT];
  client.setQueryData(page, {});
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/sales/booking/trial-dates?studentId=${STUDENT}`,
  });
  await walkToReview();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: expect.stringMatching(/^\/sales\/booking\/teachers/),
  });
  const slots = mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map((c: unknown[]) => String(c[0]))
    .find((p) => p.includes('/slots'));
  expect(slots).toMatch(/^\/sales\/booking\/slots/);
  expect(slots).not.toContain('excludeLessonId');
  expect(screen.getByText(t.trialDate.newLesson)).toBeTruthy();

  await fireEvent.press(await screen.findByRole('button', { name: t.trialDate.submit }));
  expect(await screen.findByText(t.trialDate.done)).toBeTruthy();
  // The student page under the wizard shows the new trial once it is back.
  expect(client.getQueryState(page)?.isInvalidated).toBe(true);
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/sales/booking/trial-date/check',
    body: expect.objectContaining({ studentIds: [STUDENT] }),
  });
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/sales/booking/trial-date',
    body: expect.objectContaining({
      studentIds: [STUDENT],
      kind: 'trial',
      package: 'trial',
      teacherId: maryam.id,
    }),
  });
  await fireEvent.press(screen.getByRole('button', { name: t.trialDate.close }));
  expect(mockReplace).toHaveBeenCalledWith('/sales/inbox');
});
