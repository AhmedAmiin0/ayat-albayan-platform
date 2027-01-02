import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { jana, lesson, yusuf } from '@/today/testing/fixtures';
import { DetailsStudents } from './DetailsStudents';

const mockHeld = { list: ['booking.write'] };
jest.mock('@ab/mobile-kit/auth/use-permissions', () => ({
  ...jest.requireActual('@ab/mobile-kit/auth/use-permissions'),
  usePermissions: () => (key: string) => mockHeld.list.includes(key),
}));
const mockPushInTab = jest.fn();
jest.mock('@/core/nav/back-within', () => ({
  ...jest.requireActual('@/core/nav/back-within'),
  pushInTab: (h: string) => mockPushInTab(h),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
// 16:50 Riyadh: the 16:00 lesson has started.
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({ useNow: () => new Date('2026-10-01T13:50:00Z') }));

const sent = { id: 'r', status: 'submitted' as const, sent_at: '2026-10-01T13:48:00Z' };
const draft = { id: 'd', status: 'draft' as const };
const onLeave = jest.fn();

beforeEach(() => jest.clearAllMocks());

test.each([
  ['no report yet', [yusuf], t.reports.open],
  [
    'a draft for one of two',
    [
      { ...yusuf, report: sent },
      { ...jana, report: draft },
    ],
    t.reports.group.write.replace('{name}', jana.name),
  ],
  ['every report sent', [{ ...yusuf, report: sent }], t.reports.view],
])('teacher, %s: the one button reads its reportStage label', async (_case, students, label) => {
  await render(
    <DetailsStudents lesson={lesson({ id: 'l', students })} role="teacher" onLeave={onLeave} />,
  );
  expect(screen.getAllByRole('button', { name: label })).toHaveLength(1);
});

test('before the start or on a cancelled lesson: no report button', async () => {
  const ahead = lesson({ id: 'l', starts_at: '2026-10-01T15:00:00.000Z' });
  const { rerender } = await render(
    <DetailsStudents lesson={ahead} role="teacher" onLeave={onLeave} />,
  );
  expect(screen.queryByRole('button', { name: t.reports.open })).toBeNull();
  const off = lesson({ id: 'l', status: 'cancelled_by_teacher' });
  await rerender(<DetailsStudents lesson={off} role="teacher" onLeave={onLeave} />);
  expect(screen.queryByRole('button', { name: t.reports.open })).toBeNull();
});

test('onReport given: the sheet closes, then onReport(target), never the reports tab', async () => {
  const onReport = jest.fn();
  await render(
    <DetailsStudents
      lesson={lesson({ id: 'l' })}
      role="teacher"
      onLeave={onLeave}
      onReport={onReport}
    />,
  );
  await fireEvent.press(screen.getByRole('button', { name: t.reports.open }));
  expect(onLeave).toHaveBeenCalled();
  expect(onReport).toHaveBeenCalledWith({ lessonId: 'l' });
  expect(mockPushInTab).not.toHaveBeenCalled();
});

test('one of two sent: the button names who is left and opens that student’s form', async () => {
  const students = [
    { ...yusuf, report: sent },
    { ...jana, report: null },
  ];
  const both = lesson({ id: 'l', status: 'completed', students });
  await render(<DetailsStudents lesson={both} role="teacher" onLeave={onLeave} />);
  const write = t.reports.group.write.replace('{name}', jana.name);
  await fireEvent.press(screen.getByRole('button', { name: write }));
  expect(mockPushInTab).toHaveBeenCalledWith(`/teacher/reports/l?student=${jana.id}`);
});

test('no onReport: the default reportHref in the current tab, as before', async () => {
  await render(<DetailsStudents lesson={lesson({ id: 'l' })} role="teacher" onLeave={onLeave} />);
  await fireEvent.press(screen.getByRole('button', { name: t.reports.open }));
  expect(mockPushInTab).toHaveBeenCalledWith('/teacher/reports/l');
});

test('a place that is not on the package is marked for the office, never for a teacher', async () => {
  const free = lesson({ id: 'l', students: [{ ...yusuf, free: true }, jana] });
  const { rerender } = await renderWithQuery(
    <DetailsStudents lesson={free} role="admin" onLeave={onLeave} />,
  );
  expect(screen.getAllByText(t.lessons.place.freeMark)).toHaveLength(1);
  mockHeld.list = [];
  await rerender(<DetailsStudents lesson={free} role="teacher" onLeave={onLeave} />);
  expect(screen.queryByText(t.lessons.place.freeMark)).toBeNull();
});
