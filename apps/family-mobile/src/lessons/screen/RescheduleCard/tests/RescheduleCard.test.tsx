import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { lesson, student } from '@/portal/portal.fixtures';
import { RescheduleCard } from '@/lessons/screen/RescheduleCard';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const now = new Date('2026-11-16T10:00:00.000Z');
const A = t.portal.actions;
const S = t.portal.lessonScreen;
const FREE = '2026-11-18T14:30:00.000Z';
const RESULT = { lesson_id: 'l', status: 'scheduled', counts: false };
const own = () =>
  lesson(now, 24 * 60, {
    status: 'scheduled',
    family: { group: false, counts: false, request: null },
  });
const show = (l = own(), at = now) =>
  renderWithQuery(<RescheduleCard lesson={l} student={student()} now={at} />, freshQueryClient());

/** Opens the sheet, picks the one free start and sends the request. */
async function askAnotherTime() {
  await fireEvent.press(screen.getByRole('button', { name: A.request }));
  await fireEvent.press(await screen.findByRole('radio', { name: /^(17:30|5:30 م)$/ }));
  await fireEvent.press(screen.getByRole('button', { name: A.send }));
}

beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(() => ({
    tz: 'Asia/Riyadh',
    step_min: 45,
    slots: [{ starts_at: FREE, ends_at: FREE }],
  }));
});

test('the section, its hint and «اطلب موعدًا آخر»; the picked start goes as a UTC instant', async () => {
  mockApi.onWrite(() => RESULT);
  await show();
  expect(screen.getByRole('header', { name: S.reschedule })).toBeTruthy();
  expect(screen.getByText(S.rescheduleHint)).toBeTruthy();
  await askAnotherTime();
  expect(await screen.findByText(A.sentNotice)).toBeTruthy();
  expect(mockApi.writes()[0]).toMatchObject({
    method: 'POST',
    path: expect.stringMatching(/\/lessons\/.+\/request$/),
    body: { startsAt: FREE },
  });
});

test.each(['conflict', 'proposal_pending', 'lesson_started'] as const)(
  'a refused request (%s) says why in the family’s words',
  async (code) => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code })));
    await show();
    await askAnotherTime();
    expect(await screen.findByText(A.errors[code])).toBeTruthy();
  },
);

test('a waiting request: the asked time and «سحب الطلب», no second request', async () => {
  mockApi.onWrite(() => RESULT);
  const request = {
    id: 'r',
    status: 'pending' as const,
    proposed_starts_at: FREE,
    note: null,
    decision_note: null,
    decided_at: null,
  };
  await show(
    lesson(now, 24 * 60, { status: 'scheduled', family: { group: false, counts: false, request } }),
  );
  expect(screen.getByText(/^طلبتم /)).toBeTruthy();
  expect(screen.getByText(S.pendingHint)).toBeTruthy();
  expect(screen.queryByRole('button', { name: A.request })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: A.withdraw }));
  await waitFor(() => expect(screen.getByText(A.withdrawnNotice)).toBeTruthy());
  expect(mockApi.writes()[0]?.path).toMatch(/\/lessons\/.+\/withdraw$/);
});

test('a started lesson or a group lesson offers no change', async () => {
  await show(own(), new Date(Date.parse(own().starts_at) + 60_000));
  expect(screen.queryByRole('header', { name: S.reschedule })).toBeNull();
  await show(
    lesson(now, 24 * 60, {
      status: 'scheduled',
      family: { group: true, counts: false, request: null },
    }),
  );
  expect(screen.queryByRole('header', { name: S.reschedule })).toBeNull();
});
