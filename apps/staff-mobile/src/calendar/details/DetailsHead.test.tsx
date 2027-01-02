import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { jana, lesson, yusuf } from '@/today/testing/fixtures';
import { DetailsHead } from './DetailsHead';

const AHEAD = '2099-10-01T14:00:00.000Z';

describe('DetailsHead of a held lesson with one of two reports sent', () => {
  const sent = { id: 'r', status: 'submitted' as const };
  const held = lesson({
    id: 'l1',
    status: 'completed',
    students: [
      { ...yusuf, report: sent },
      { ...jana, report: null },
    ],
  });
  const left = t.reports.group.left.one.replace('{names}', jana.name);

  it('tells the teacher who is left, not that the lesson is done', async () => {
    await renderWithQuery(<DetailsHead lesson={held} role="teacher" />);
    expect(screen.getByText(left)).toBeTruthy();
    expect(screen.queryByText(t.enums.lessonStatus.completed)).toBeNull();
  });

  it('keeps the lesson’s own status for the admin', async () => {
    await renderWithQuery(<DetailsHead lesson={held} role="admin" />);
    expect(screen.getByText(t.enums.lessonStatus.completed)).toBeTruthy();
    expect(screen.queryByText(left)).toBeNull();
  });
});

it('a coming lesson of two that was called off shows its status to the teacher', async () => {
  const students = [
    { ...yusuf, report: null },
    { ...jana, report: null },
  ];
  const off = lesson({ id: 'l1', status: 'excused', starts_at: AHEAD, students });
  await renderWithQuery(<DetailsHead lesson={off} role="teacher" />);
  expect(screen.getByText(t.enums.lessonStatus.excused)).toBeTruthy();
  expect(screen.queryByText(/^بقي/)).toBeNull();
});

describe('DetailsHead — «أكّد المعلم الحضور» (docs/46 C4)', () => {
  it('shows the chip once the teacher said «سأحضر»', async () => {
    const said = lesson({ id: 'l1', starts_at: AHEAD, teacher_confirmed_at: AHEAD });
    await renderWithQuery(<DetailsHead lesson={said} role="admin" />);
    expect(screen.getByText(t.teacherBoard.teacherConfirmed)).toBeTruthy();
  });

  it('nothing before she confirms', async () => {
    await renderWithQuery(
      <DetailsHead lesson={lesson({ id: 'l1', starts_at: AHEAD })} role="admin" />,
    );
    expect(screen.queryByText(t.teacherBoard.teacherConfirmed)).toBeNull();
  });
});

test('a lesson given to somebody else at its hour says so, never that it moved', async () => {
  const given = lesson({ id: 'l1', status: 'rescheduled', given_to_stand_in: true });
  await renderWithQuery(<DetailsHead lesson={given} role="teacher" />);
  expect(screen.getByText(t.lessons.givenAway.full)).toBeTruthy();
  expect(screen.queryByText(t.enums.lessonStatus.rescheduled)).toBeNull();
});
