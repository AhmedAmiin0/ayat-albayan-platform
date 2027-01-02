import type { TeacherLogRow, TeacherAttendanceTable } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { monthOf } from '@/sales/sales';
import { renderWithQuery } from '@/test/query';
import { fileAnswers, LESSON, STUDENT_ID } from '@/teacher/student-file/file-fixtures';
import { TeacherStudentFileScreen } from '@/teacher/student-file/TeacherStudentFileScreen/TeacherStudentFileScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (h: string) => mockPush(h),
    back: jest.fn(),
    canDismiss: () => true,
    replace: jest.fn(),
  },
  useLocalSearchParams: () => ({ id: '30000000-0000-4000-8000-000000000008' }),
}));
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-11-11T12:00:00Z'),
}));
jest.mock('@ab/mobile-kit/lib/clock/device-clock', () => ({ deviceUses24: () => true }));

const log = t.sales.student.log;
const before = (text: string) => new RegExp(text.split('{')[0] ?? text);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(byPath(fileAnswers()));
});

test('opens on «الحلقات»: the next 14 days, a moved one with its new time and reason', async () => {
  await renderWithQuery(<TeacherStudentFileScreen />);
  expect(await screen.findByText(t.teacherFile.upcoming)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/teachers/me/students/${STUDENT_ID}?with=given_to_stand_in`,
  });
  expect(screen.getByText(before(log.movedTo))).toBeTruthy();
  // The column header over the upcoming rows, and again over the month's.
  await screen.findByText(log.cancelReason.replace('{reason}', 'اعتذار الأسرة'));
  expect(screen.getAllByText(log.columns.report)).toHaveLength(2);
  await fireEvent.press(screen.getByText(log.moveReason.replace('{reason}', 'سفر الأسرة')));
  expect(mockPush).not.toHaveBeenCalled();
});

test('the month log: outcomes, the cancel and move reasons, the report action per row', async () => {
  await renderWithQuery(<TeacherStudentFileScreen />);
  expect(
    await screen.findByText(log.cancelReason.replace('{reason}', 'اعتذار الأسرة')),
  ).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/teachers/me/students/${STUDENT_ID}/attendance?with=given_to_stand_in%2Creports_left`,
  });
  expect(screen.getByText(before(log.movedFrom))).toBeTruthy();
  expect(screen.getByText(log.moveReason.replace('{reason}', 'مرض المعلمة'))).toBeTruthy();
  expect(screen.getAllByText(t.reports.edit)).toHaveLength(1);
  expect(screen.getAllByText(t.reports.view)).toHaveLength(2);
  expect(screen.getAllByText(t.teacherBoard.writeReport)).toHaveLength(1);
});

test('an unwritten reportable row opens its form; a cancelled one opens nothing', async () => {
  await renderWithQuery(<TeacherStudentFileScreen />);
  await fireEvent.press(
    await screen.findByText(log.cancelReason.replace('{reason}', 'اعتذار الأسرة')),
  );
  expect(mockPush).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText(t.teacherBoard.writeReport));
  expect(mockPush).toHaveBeenCalledWith(
    `/teacher/students/report/${LESSON.write}?student=${STUDENT_ID}`,
  );
  await fireEvent.press(screen.getByText(t.reports.edit));
  expect(mockPush).toHaveBeenCalledWith(
    `/teacher/students/report/${LESSON.edit}?student=${STUDENT_ID}`,
  );
});

test('another student is left: the row still opens its own report, a button opens the other', async () => {
  const answers = fileAnswers();
  const left = [{ id: 's-2', name: 'جنى' }];
  mockApi.onRead(
    byPath(async (path: string) => {
      const body = await answers(path);
      if (!path.includes('/attendance')) return body;
      const log = body as TeacherAttendanceTable;
      const named = (row: TeacherLogRow) =>
        row.lesson_id === LESSON.edit ? { ...row, reports_left: left } : row;
      return { ...log, items: log.items.map(named) };
    }),
  );
  await renderWithQuery(<TeacherStudentFileScreen />);
  const write = t.reports.group.write.replace('{name}', 'جنى');
  await fireEvent.press(await screen.findByRole('button', { name: write }));
  expect(mockPush).toHaveBeenLastCalledWith(`/teacher/students/report/${LESSON.edit}?student=s-2`);
  await fireEvent.press(screen.getByText(t.reports.edit));
  expect(mockPush).toHaveBeenLastCalledWith(
    `/teacher/students/report/${LESSON.edit}?student=${STUDENT_ID}`,
  );
});

test('a month pill reads that month in her zone', async () => {
  await renderWithQuery(<TeacherStudentFileScreen />);
  await fireEvent.press(await screen.findByRole('tab', { name: monthOf('2026-10') }));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/teachers/me/students/${STUDENT_ID}/attendance?month=2026-10&with=given_to_stand_in%2Creports_left`,
  });
});

test('the lesson panel and the pane tabs scroll with the log, so a long file reaches its end', async () => {
  await renderWithQuery(<TeacherStudentFileScreen />);
  const list = await screen.findByLabelText(t.teacherBoard.attendanceLog);
  expect(within(list).getByTestId('lesson-panel')).toBeTruthy();
  expect(within(list).getByRole('tab', { name: t.teacherBoard.lessonsTab })).toBeTruthy();
});
