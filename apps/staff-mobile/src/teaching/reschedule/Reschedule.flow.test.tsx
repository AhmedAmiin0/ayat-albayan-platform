import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { answered } from '@/today/testing/answered';
import { lesson, pending } from '@/today/testing/fixtures';
import { NOW, SAT_17, SLOTS, SUN_17 } from './fixtures';
import { RescheduleSheet } from './RescheduleSheet';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const dayKey = ['lessons', 'day', { date: '2026-10-01', tz: 'Asia/Riyadh' }];
const endOf = (startsAt: string) => new Date(Date.parse(startsAt) + 45 * 60_000).toISOString();
const moved = (startsAt: string) =>
  answered(lesson({ id: 'new', starts_at: startsAt, ends_at: endOf(startsAt) }));

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(() => SLOTS);
  mockApi.reset('write');
  jest.useFakeTimers({ now: NOW, advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

async function openSheet(l = pending) {
  const onClose = jest.fn();
  const client = createTestQueryClient();
  client.setQueryData(dayKey, [l]);
  await renderWithQuery(<RescheduleSheet lesson={l} onClose={onClose} />, client);
  await screen.findByRole('radio', { name: '17:00' });
  return { onClose, client };
}

const slotsUrl = (from: string, to: string) =>
  `/booking/slots?teacherId=t1&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&durationMin=45&studentIds=s1`;

test('the free slots of the same teacher, the lesson’s week from now, its length and students; busy ones hidden', async () => {
  await openSheet();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: slotsUrl('2026-10-01T13:20:00.000Z', '2026-10-02T21:00:00.000Z'),
  });
  expect(screen.getByRole('button', { name: t.schedule.prevWeek })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: t.schedule.nextWeek }));
  expect(mockApi.reads().at(-1)).toEqual({
    method: 'GET',
    path: slotsUrl('2026-10-02T21:00:00.000Z', '2026-10-09T21:00:00.000Z'),
  });
  await screen.findByRole('radio', { name: '17:00' });
  expect(screen.getByRole('header', { name: t.lessons.rescheduleTitle })).toBeTruthy();
  expect(
    screen.getByText(t.reschedule.current.replace('{when}', 'الخميس 1 أكتوبر 16:00 بتوقيتك')),
  ).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'السبت 3 أكتوبر', checked: true })).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'الأحد 4 أكتوبر' })).toBeTruthy();
  expect(screen.getByRole('radio', { name: '18:00' })).toBeTruthy();
  expect(screen.queryByRole('radio', { name: '19:00' })).toBeNull();
  expect(screen.getByRole('button', { name: t.lessons.rescheduleSubmit })).toBeDisabled();
  expect(screen.getByText(t.lessons.newTimeHint)).toBeTruthy();
});

test('«هذه الحلقة فقط»: Sunday 17:00 sends scope one; the guardian’s confirmation is said', async () => {
  mockApi.onWrite(() => moved(SUN_17));
  const { onClose, client } = await openSheet();
  await fireEvent.press(screen.getByRole('radio', { name: 'الأحد 4 أكتوبر' }));
  await fireEvent.press(screen.getByRole('radio', { name: '17:00' }));
  expect(
    screen.getByText(t.booking.picked.replace('{when}', 'الأحد 4 أكتوبر 17:00 بتوقيتك')),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.lessons.rescheduleSubmit }));

  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/lessons/l-pending/reschedule',
    body: { scope: 'one', startsAt: SUN_17 },
  });
  expect(await screen.findByText(t.lessons.rescheduled)).toBeTruthy();
  expect(
    screen.getByText(t.reschedule.newWhen.replace('{when}', 'الأحد 4 أكتوبر 17:00 بتوقيتك')),
  ).toBeTruthy();
  // Confirmation is required by default, so the moved lesson needs confirmation.
  expect(screen.getByText(t.enums.lessonStatus.scheduled)).toBeTruthy();
  expect(screen.queryByText(t.lessons.noConfirm.scheduled)).toBeNull();
  expect(screen.getByText(t.reschedule.guardianNote)).toBeTruthy();
  // Today and the calendars refetch.
  expect(client.getQueryState(dayKey)?.isInvalidated).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: t.reschedule.done }));
  expect(onClose).toHaveBeenCalled();
});

test('«هذه الحلقة وكل ما بعدها»: the new weekly rule, the slot’s day plus the days added', async () => {
  mockApi.onWrite(() => moved(SAT_17));
  await openSheet();
  await fireEvent.press(screen.getByRole('radio', { name: t.lessons.scope.rule }));
  await fireEvent.press(screen.getByRole('radio', { name: '17:00' }));
  expect(screen.getByRole('checkbox', { name: t.enums.weekday['6'], checked: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('checkbox', { name: t.enums.weekday['2'] }));
  await fireEvent.press(screen.getByRole('button', { name: t.lessons.rescheduleSubmit }));

  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/lessons/l-pending/reschedule',
    body: {
      scope: 'rule',
      newRule: {
        teacherId: 't1',
        byday: [2, 6],
        startTimeLocal: '17:00',
        tz: 'Asia/Riyadh',
        durationMin: 45,
        startsOn: '2026-10-03',
      },
    },
  });
  expect(await screen.findByText(t.reschedule.seriesMoved)).toBeTruthy();
});

test('a lesson outside a series moves alone: no scope choice', async () => {
  await openSheet(lesson({ id: 'solo', rule_id: null }));
  expect(screen.queryByLabelText(t.lessons.scopeLabelMove)).toBeNull();
  expect(screen.queryByRole('radio', { name: t.lessons.scope.rule })).toBeNull();
});

test('closed: nothing renders and nothing is asked', async () => {
  await renderWithQuery(<RescheduleSheet lesson={null} onClose={jest.fn()} />);
  expect(screen.queryByRole('header', { name: t.lessons.rescheduleTitle })).toBeNull();
  expect(mockApi.reads()).toHaveLength(0);
});
