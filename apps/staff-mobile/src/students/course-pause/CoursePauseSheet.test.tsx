import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { localDay } from '@/payments';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { CoursePauseSection } from './CoursePauseSection';
import { NOW, pauseResult, pauseState } from './fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.coursePause;
/** Not paused; the preview counts 3 lessons for an open-ended window, 2 once it ends. */
const serve = async (path: string) => {
  if (path === '/students/s1/course-pause') return pauseState();
  if (path.startsWith('/students/s1/course-pause/preview'))
    return { from_date: '2026-10-28', until_date: null, lessons: path.includes('until=') ? 2 : 3 };
  throw new ApiError(404);
};

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(byPath(serve));
  mockApi.reset('write');
  fakeNow(NOW);
});
afterEach(() => jest.useRealTimers());

const openSheet = async () => {
  await renderWithQuery(<CoursePauseSection studentId="s1" />);
  await fireEvent.press(await screen.findByRole('button', { name: c.action }));
  await screen.findByRole('header', { name: c.title });
};

test('from today (never a day before), until off with its hint, the live count and the no-message note', async () => {
  await openSheet();
  expect(screen.getByText(localDay('2026-10-28'))).toBeTruthy();
  const before = screen.getByRole('button', { name: t.payments.mobile.dayBefore });
  expect(before.props.accessibilityState.disabled).toBe(true);
  expect(screen.getByText(c.untilHint)).toBeTruthy();
  expect(await screen.findByText(c.preview.few.replace('{n}', '3'))).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/students/s1/course-pause/preview?from=2026-10-28',
  });
  expect(screen.getByText(c.noMessage)).toBeTruthy();
  expect(screen.getAllByRole('button', { name: c.confirm })).toHaveLength(1);
});

test('an end day recounts; the body carries from, until and the trimmed reason; then «أُوقفت الدورة مؤقتًا»', async () => {
  mockApi.onWrite(() => pauseResult());
  await openSheet();
  await fireEvent(screen.getByLabelText(c.until), 'valueChange', true);
  expect(await screen.findByText(c.preview.two)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/students/s1/course-pause/preview?from=2026-10-28&until=2026-11-03',
  });
  await fireEvent.changeText(screen.getByPlaceholderText(c.reasonHint), '  سفر الأسرة ');
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/students/s1/course-pause',
      body: { fromDate: '2026-10-28', untilDate: '2026-11-03', reason: 'سفر الأسرة' },
    }),
  );
  expect(await screen.findByText(c.done)).toBeTruthy();
  expect(screen.queryByRole('header', { name: c.title })).toBeNull();
});

test('a later start moves the window; no reason sends none; until off sends null', async () => {
  mockApi.onWrite(() => pauseResult());
  await openSheet();
  await fireEvent.press(screen.getByRole('button', { name: t.payments.mobile.dayAfter }));
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/students/s1/course-pause',
      body: { fromDate: '2026-10-29', untilDate: null },
    }),
  );
});

test('a refused start says why and keeps the sheet open', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'already_paused' })));
  await openSheet();
  await fireEvent.press(screen.getByRole('button', { name: c.confirm }));
  expect(await screen.findByText(c.errors.already_paused)).toBeTruthy();
  expect(screen.getByRole('header', { name: c.title })).toBeTruthy();
});

test('«إلغاء» closes the sheet without a write', async () => {
  await openSheet();
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  expect(screen.queryByRole('header', { name: c.title })).toBeNull();
  expect(mockApi.writes()).toHaveLength(0);
});

test('a course another student shares: says who to take off first, and blocks the confirm', async () => {
  const tie = { student: 'ليان', startsAt: '2026-11-04T14:00:00.000Z' };
  mockApi.onRead(
    byPath(async (path) => {
      if (path === '/students/s1/course-pause') return pauseState();
      throw new ApiError(409, { code: 'course_unattributed', ...tie });
    }),
  );
  await openSheet();
  expect(await screen.findByText(new RegExp(tie.student))).toBeTruthy();
  expect(screen.getByRole('button', { name: c.confirm })).toBeDisabled();
});

test('a shared course whose student has no name still says why the confirm is blocked', async () => {
  mockApi.onRead(
    byPath(async (path) => {
      if (path === '/students/s1/course-pause') return pauseState();
      throw new ApiError(409, { code: 'course_unattributed', student: '', startsAt: null });
    }),
  );
  await openSheet();
  expect(await screen.findByText(c.errors.course_unattributed)).toBeTruthy();
  expect(screen.getByRole('button', { name: c.confirm })).toBeDisabled();
});
