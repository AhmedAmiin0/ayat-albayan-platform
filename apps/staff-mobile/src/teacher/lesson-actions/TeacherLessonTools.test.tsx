import type { LessonView } from '@ab/schedule';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { dialogProps } from '@/test/pickers/native-picker';
import { renderWithQuery } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import { TeacherLessonTools } from './TeacherLessonTools';
import { answered } from '@/today/testing/answered';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
// An hour before the fixture's 13:00Z start.
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T12:00:00Z'),
}));

const w = t.teacherBoard;

const onDone = jest.fn();

function Tools({ l }: { l: LessonView }) {
  return <TeacherLessonTools lesson={l} onDone={onDone} />;
}

beforeEach(() => jest.clearAllMocks());

test('before the start: «سأحضر» posts confirm-attendance, then onDone and the chip', async () => {
  const confirmed = lesson({ id: 'l1', teacher_confirmed_at: '2026-10-01T12:00:00Z' });
  mockApi.onWrite(() => answered(confirmed));
  await renderWithQuery(<Tools l={lesson({ id: 'l1' })} />);
  await fireEvent.press(screen.getByRole('button', { name: w.confirm }));
  await waitFor(() => expect(onDone).toHaveBeenCalledWith(w.confirmedOk));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/teachers/me/lessons/l1/confirm-attendance',
    body: undefined,
  });
  expect(screen.getByText(w.confirmedChip)).toBeTruthy();
  expect(screen.queryByRole('button', { name: w.confirm })).toBeNull();
});

test('a refused «سأحضر» (409 lesson_started) says so', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'lesson_started' })));
  await renderWithQuery(<Tools l={lesson({ id: 'l1' })} />);
  await fireEvent.press(screen.getByRole('button', { name: w.confirm }));
  expect(await screen.findByText(w.lessonStarted)).toBeTruthy();
});

test('«إلغاء الحلقة» opens the reason form in place; a landed cancel calls onDone', async () => {
  mockApi.onWrite(() => answered(lesson({ id: 'l1', status: 'cancelled_by_teacher' })));
  await renderWithQuery(<Tools l={lesson({ id: 'l1' })} />);
  await fireEvent.press(screen.getByRole('button', { name: w.cancel }));
  expect(screen.getByTestId('teacher-cancel-form')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(new RegExp(w.reason)), 'سفر');
  await fireEvent.press(screen.getByRole('button', { name: w.cancelSubmit }));
  await waitFor(() => expect(onDone).toHaveBeenCalledWith(w.cancelledOk));
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId('teacher-cancel-form')).toBeNull();
});

test('«تغيير الموعد» opens the move form in place; closing it brings the actions back', async () => {
  await renderWithQuery(<Tools l={lesson({ id: 'l1' })} />);
  await fireEvent.press(screen.getByRole('button', { name: t.teacherLessonPanel.reschedule }));
  expect(screen.getByTestId('teacher-move-form')).toBeTruthy();
  expect(screen.queryByRole('button', { name: w.cancel })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(screen.queryByTestId('teacher-move-form')).toBeNull();
  expect(screen.getByRole('button', { name: w.cancel })).toBeTruthy();
});

test('a landed move posts her new time, closes the form and calls onDone', async () => {
  mockApi.onWrite(() => answered(lesson({ id: 'l1' })));
  await renderWithQuery(<Tools l={lesson({ id: 'l1' })} />);
  await fireEvent.press(screen.getByRole('button', { name: t.teacherLessonPanel.reschedule }));
  const submit = () => screen.getByRole('button', { name: t.teacherLessonPanel.submit });
  // The time the lesson has: nothing to save, so the family never hears of a move that is none.
  expect(submit()).toBeDisabled();
  await fireEvent.press(screen.getByTestId('time-picker-open'));
  const { onValueChange } = await dialogProps();
  await act(() => onValueChange({}, new Date(2000, 0, 1, 23, 30)));
  await fireEvent.press(submit());
  await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.teacherLessonPanel.moved));
  expect(mockApi.writes()).toContainEqual(
    expect.objectContaining({ method: 'POST', path: '/teachers/me/lessons/l1/reschedule' }),
  );
  expect(screen.queryByTestId('teacher-move-form')).toBeNull();
});

test('nothing to do on a started, closed or other lesson', async () => {
  await renderWithQuery(<Tools l={lesson({ id: 'l2', status: 'cancelled_by_admin' })} />);
  expect(screen.queryByRole('button', { name: w.confirm })).toBeNull();
  expect(screen.queryByRole('button', { name: w.cancel })).toBeNull();
  expect(screen.queryByRole('button', { name: t.teacherLessonPanel.reschedule })).toBeNull();
});
