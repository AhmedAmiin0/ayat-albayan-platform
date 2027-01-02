import { currentServerNow } from '@ab/client-core';
import type { PendingReportView, TeacherReportView } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { TeacherReportsScreen } from '@/teacher/screens/TeacherReportsScreen/TeacherReportsScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (h: string) => mockPush(h),
    replace: (h: string) => mockReplace(h),
    canDismiss: () => false,
  },
}));

const YUSUF = '00000000-0000-4000-8000-0000000000c1';
const student = { id: YUSUF, code: 'AB-0182', name: 'يوسف أحمد' };
const me = {
  id: '00000000-0000-4000-8000-0000000000a1',
  display_name_ar: 'أبرار',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  meeting_mode: null,
  students: [{ ...student, tz: 'Asia/Riyadh', status: 'active' }],
};
const pending: PendingReportView[] = [
  {
    lesson_id: 'l-new',
    starts_at: '2026-10-01T13:00:00Z',
    status: 'scheduled',
    student,
    report_id: null,
  },
  {
    lesson_id: 'l-draft',
    starts_at: '2026-09-30T13:00:00Z',
    status: 'scheduled',
    student: { ...student, id: 's2', name: 'جنى وليد' },
    report_id: 'r-d',
  },
];
const sent = (over: Partial<TeacherReportView>): TeacherReportView => ({
  id: 'r1',
  lesson_id: 'l-1',
  starts_at: '2026-09-29T13:00:00Z',
  student,
  attendance: 'on_time',
  grade_overall: 'excellent',
  status: 'submitted',
  submitted_at: '2026-09-29T14:00:00Z',
  can_edit: true,
  // Still open on the real clock: the chip derives from edit_until + now (docs/46 B5).
  edit_until: new Date(currentServerNow().getTime() + 20 * 60_000).toISOString(),
  pdf_status: 'ready',
  sent_at: null,
  ...over,
});
const submitted = [
  sent({}),
  sent({ id: 'r2', lesson_id: 'l-2', student: { ...student, name: 'سلمى' }, can_edit: false }),
];

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.onRead(async ({ path: p }) => {
    if (p === '/teachers/me') return me;
    if (p === '/teachers/me/pending-reports') return pending;
    return { items: submitted, total: 2, page: 1, pageSize: 25 };
  });
});

test('pending: «اكتب التقرير», or «أكمل التقرير» for a draft; a row opens the lesson’s form', async () => {
  await renderWithQuery(<TeacherReportsScreen />);
  expect(await screen.findByText(t.reports.open)).toBeTruthy();
  expect(screen.getByText(t.reports.resume)).toBeTruthy();
  await fireEvent.press(screen.getByText('جنى وليد'));
  expect(mockPush).toHaveBeenCalledWith('/teacher/reports/l-draft?student=s2');
});

test('sent: newest first from /teachers/me/reports, edit inside the window, else view', async () => {
  await renderWithQuery(<TeacherReportsScreen />);
  await fireEvent.press(await screen.findByRole('tab', { name: t.reports.submittedTitle }));
  expect(await screen.findByText('سلمى')).toBeTruthy();
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({
      method: 'GET',
      path: '/teachers/me/reports?page=1&pageSize=25',
    }),
  );
  expect(screen.getByText(t.reports.edit)).toBeTruthy();
  expect(screen.getByText(t.reports.view)).toBeTruthy();
  expect(screen.getAllByText(new RegExp(t.enums.grade.excellent))).toHaveLength(2);
  await fireEvent.press(screen.getByText('سلمى'));
  expect(mockPush).toHaveBeenCalledWith(`/teacher/reports/l-2?student=${student.id}`);
});

test('my students: each opens their «سجل التقارير»', async () => {
  await renderWithQuery(<TeacherReportsScreen />);
  await fireEvent.press(await screen.findByRole('tab', { name: t.teacherDash.myStudents }));
  await fireEvent.press(await screen.findByText(t.reports.history));
  expect(mockPush).toHaveBeenCalledWith(`/teacher/students/${YUSUF}`);
});

test('nothing pending and nothing sent yet: each list says so', async () => {
  mockApi.onRead(async ({ path: p }) =>
    p === '/teachers/me'
      ? me
      : p.endsWith('pending-reports')
        ? []
        : { items: [], total: 0, page: 1, pageSize: 25 },
  );
  await renderWithQuery(<TeacherReportsScreen />);
  expect(await screen.findByText(t.reports.noPending)).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: t.reports.submittedTitle }));
  expect(await screen.findByText(t.reports.noSubmitted)).toBeTruthy();
});

test('opened from the students tab, not drawn as a tab: back returns to the students list', async () => {
  await renderWithQuery(<TeacherReportsScreen />);
  await fireEvent.press(await screen.findByLabelText(t.common.back));
  expect(mockReplace).toHaveBeenCalledWith('/teacher/students');
});
