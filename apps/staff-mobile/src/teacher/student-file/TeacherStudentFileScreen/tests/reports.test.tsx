import type { ReportSummaryView } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { fileAnswers, LESSON, STUDENT_ID, TEACHER_ID } from '@/teacher/student-file/file-fixtures';
import { TeacherStudentFileScreen } from '@/teacher/student-file/TeacherStudentFileScreen/TeacherStudentFileScreen';
import { mockCall } from '@ab/testing/mock-call';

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

const report: ReportSummaryView = {
  id: 'r1',
  lesson_id: LESSON.edit,
  starts_at: '2026-11-10T15:00:00Z',
  lesson_no: 5,
  teacher: { id: TEACHER_ID, display_name_ar: 'أبرار' },
  attendance: 'on_time',
  grade_overall: 'excellent',
  status: 'submitted',
  version: 1,
  pdf_status: 'ready',
  sent_at: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  const file = fileAnswers();
  mockApi.onRead(async ({ path: p }) =>
    p.startsWith(`/students/${STUDENT_ID}/reports`)
      ? { items: [report], total: 1, page: 1, pageSize: 10, series: [] }
      : file(p),
  );
});

test('«التقارير»: read only once chosen; her own report opens its form', async () => {
  await renderWithQuery(<TeacherStudentFileScreen />);
  const tab = await screen.findByRole('tab', { name: t.teacherBoard.reportsTab });
  const reads = () =>
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .filter(([p]) => p.startsWith('/students/'));
  expect(reads()).toHaveLength(0);
  await fireEvent.press(tab);
  await fireEvent.press(await screen.findByText(new RegExp(t.enums.grade.excellent)));
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({
      method: 'GET',
      path: `/students/${STUDENT_ID}/reports?page=1&pageSize=10`,
    }),
  );
  expect(mockPush).toHaveBeenCalledWith(
    `/teacher/students/report/${LESSON.edit}?student=${STUDENT_ID}`,
  );
  expect(screen.getByText(t.mobileStudentFile.recordings.button)).toBeTruthy();
});
