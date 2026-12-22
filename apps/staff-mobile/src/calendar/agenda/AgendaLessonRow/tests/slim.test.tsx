import { fireEvent, screen } from '@testing-library/react-native';
import { AppText, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import { AgendaLessonRow } from '@/calendar/agenda/AgendaLessonRow/AgendaLessonRow';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
// 16:20 Riyadh: the 16:00 lesson is live; the 19:00 one is hours away.
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T13:20:00Z'),
}));

const live = lesson({ id: 'live' });
const later = lesson({
  id: 'later',
  starts_at: '2026-10-01T16:00:00.000Z',
  ends_at: '2026-10-01T16:45:00.000Z',
});
const lead = <AppText>قيادة</AppText>;
const more = `${t.common.more} — يوسف أحمد`;

test('with a details sheet: the lead and ⋯ only; ⋯ opens the details for this lesson', async () => {
  const onOpen = jest.fn();
  await renderWithQuery(
    <AgendaLessonRow lesson={later} onReschedule={jest.fn()} lead={lead} onOpen={onOpen} />,
  );
  expect(screen.getByText('قيادة')).toBeTruthy();
  expect(screen.queryByRole('button', { name: new RegExp(t.lessons.rescheduleSubmit) })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: more }));
  expect(onOpen).toHaveBeenCalledWith(later);
});

test('while its room is open the live join leads in place of the lead', async () => {
  await renderWithQuery(
    <AgendaLessonRow lesson={live} onReschedule={jest.fn()} lead={lead} onOpen={jest.fn()} />,
  );
  expect(screen.getByRole('button', { name: t.classroom.enter })).toBeTruthy();
  expect(screen.queryByText('قيادة')).toBeNull();
});

test('no lead and no live room: ⋯ alone, still one row', async () => {
  await renderWithQuery(
    <AgendaLessonRow lesson={later} onReschedule={jest.fn()} onOpen={jest.fn()} />,
  );
  expect(screen.getByTestId('lesson-row-foot')).toHaveStyle({ flexDirection: 'row' });
  expect(screen.getByRole('button', { name: more })).toBeTruthy();
});

test('no details sheet to open: every default action stays on the row', async () => {
  await renderWithQuery(<AgendaLessonRow lesson={later} onReschedule={jest.fn()} />);
  const move = `${t.lessons.rescheduleSubmit} — يوسف أحمد`;
  expect(screen.getByRole('button', { name: move })).toBeTruthy();
  expect(screen.queryByRole('button', { name: more })).toBeNull();
});

test('her own actions (join false) keep the row as it was: no ⋯', async () => {
  await renderWithQuery(
    <AgendaLessonRow lesson={later} onReschedule={jest.fn()} onOpen={jest.fn()} join={false} />,
  );
  expect(screen.queryByRole('button', { name: more })).toBeNull();
});
