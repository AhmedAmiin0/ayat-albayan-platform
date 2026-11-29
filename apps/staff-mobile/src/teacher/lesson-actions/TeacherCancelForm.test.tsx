import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { answered } from '@/today/testing/answered';
import { lesson } from '@/today/testing/fixtures';
import { TeacherCancelForm } from './TeacherCancelForm';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.teacherBoard;
const onDone = jest.fn();
const onClose = jest.fn();
const show = () =>
  renderWithQuery(<TeacherCancelForm lessonId="l1" onClose={onClose} onDone={onDone} />);

beforeEach(() => jest.clearAllMocks());

test('the hint and the reason; «تأكيد الإلغاء» without a reason says it is required, sends nothing', async () => {
  await show();
  expect(screen.getByText(w.cancelHint)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: w.cancelSubmit }));
  expect(screen.getByText(w.reasonRequired)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(new RegExp(w.reason)), '   ');
  await fireEvent.press(screen.getByRole('button', { name: w.cancelSubmit }));
  expect(mockApi.writes()).toHaveLength(0);
});

test('a reason: POST /teachers/me/lessons/:id/cancel {reason}, then «أُلغيت الحلقة…»', async () => {
  mockApi.onWrite(() => answered(lesson({ id: 'l1', status: 'cancelled_by_teacher' })));
  await show();
  await fireEvent.changeText(screen.getByLabelText(new RegExp(w.reason)), ' مرض ');
  await fireEvent.press(screen.getByRole('button', { name: w.cancelSubmit }));
  await waitFor(() => expect(onDone).toHaveBeenCalledWith(w.cancelledOk));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/teachers/me/lessons/l1/cancel',
    body: {
      reason: 'مرض',
    },
  });
});

test('409 lesson_started: the line says the lesson started; nothing is announced', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'lesson_started' })));
  await show();
  await fireEvent.changeText(screen.getByLabelText(new RegExp(w.reason)), 'سفر');
  await fireEvent.press(screen.getByRole('button', { name: w.cancelSubmit }));
  expect(await screen.findByText(w.lessonStarted)).toBeTruthy();
  expect(onDone).not.toHaveBeenCalled();
});

test('«تراجع» closes the form', async () => {
  await show();
  await fireEvent.press(screen.getByRole('button', { name: w.keep }));
  expect(onClose).toHaveBeenCalled();
});
