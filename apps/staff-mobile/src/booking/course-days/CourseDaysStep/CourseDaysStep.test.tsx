import { aWeeklyRead } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { dropDay, pickDay, pickStart, weeklyAsked } from '@/booking/testing/course-days';
import { maryam } from '@/booking/testing/fixtures';
import { localDay } from '@/core/lib/money/format';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';
import { CourseDaysStep } from './CourseDaysStep';
import type { CourseDaysStepProps } from './CourseDaysStep.types';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

/** Thursday 1 Oct 2026, 09:00 Riyadh: the server's now. */
const NOW = new Date('2026-10-01T06:00:00Z');
/** Today 18:00 and Sunday 4 Oct 17:00, Riyadh. */
const THU_18 = '2026-10-01T15:00:00.000Z';
const SUN_17 = '2026-10-04T14:00:00.000Z';
const STUDENT = '44444444-4444-4444-8444-444444444444';
const COURSE = '88888888-8888-4888-8888-888888888888';

async function renderStep(picks: string[], over: Partial<CourseDaysStepProps> = {}) {
  const onChange = jest.fn();
  const onNext = jest.fn();
  const step = { teacherId: maryam.id, tz: 'Asia/Riyadh', durationMin: 45, opens: '2026-10-01' };
  const plan = { most: 2, lessonsTotal: 8, blockBusy: true, picks, onChange, onNext };
  await renderWithQuery(<CourseDaysStep {...step} {...plan} {...over} />);
  return { onChange, onNext };
}

const asked = () => weeklyAsked(mockApi.reads().map((read) => read.path));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(NOW);
  mockApi.onRead(() => aWeeklyRead().build());
});
afterEach(() => jest.useRealTimers());

test('the weekly read: teacher, length and zone from the first day, a week per lesson', async () => {
  await renderStep([], { exclude: { course: COURSE, studentIds: [STUDENT] } });
  await waitFor(() => expect(asked().get('teacherId')).toBe(maryam.id));
  const query = asked();
  expect(query.get('durationMin')).toBe('45');
  expect(query.get('tz')).toBe('Asia/Riyadh');
  expect(query.get('from')).toBe('2026-10-01');
  expect(query.get('weeks')).toBe('8');
  expect(query.get('studentIds')).toBe(STUDENT);
  expect(query.get('excludeCourse')).toBe(COURSE);
});

test('the first day starts at the server’s today, never before it', async () => {
  await renderStep([]);
  const hint = t.courseDays.startHint.replace('{date}', localDay('2026-10-01'));
  expect(await screen.findByText(hint)).toBeTruthy();
});

test('each day with its time is its first lesson from the start; Next moves on', async () => {
  const { onChange, onNext } = await renderStep([]);
  await pickDay(0, '17:00');
  expect(onChange).toHaveBeenLastCalledWith([SUN_17]);
  await pickDay(4, '18:00');
  expect(onChange).toHaveBeenLastCalledWith([THU_18, SUN_17]);
  await fireEvent.press(screen.getByRole('button', { name: t.booking.next }));
  expect(onNext).toHaveBeenCalledTimes(1);
});

test('a time already passed today is a week on', async () => {
  const { onChange } = await renderStep([]);
  await pickDay(4, '08:00');
  expect(onChange).toHaveBeenLastCalledWith(['2026-10-08T05:00:00.000Z']);
});

test('prefilled days: untouched, nothing goes back; the same time again, the same picks', async () => {
  const { onChange } = await renderStep([THU_18, SUN_17]);
  const sunday = { name: t.enums.weekday['0'], checked: true };
  expect(await screen.findByRole('checkbox', sunday)).toBeTruthy();
  expect(onChange).not.toHaveBeenCalled();
  await dropDay(0);
  expect(onChange).toHaveBeenLastCalledWith([THU_18]);
  await pickDay(0, '17:00');
  expect(onChange).toHaveBeenLastCalledWith([THU_18, SUN_17]);
});

test('a later first day moves every pick and reads from it', async () => {
  const { onChange } = await renderStep([SUN_17]);
  await pickStart('2026-10-10');
  expect(onChange).toHaveBeenLastCalledWith(['2026-10-11T14:00:00.000Z']);
  await waitFor(() => expect(asked().get('from')).toBe('2026-10-10'));
});
