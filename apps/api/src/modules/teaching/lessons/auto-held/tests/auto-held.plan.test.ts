import { describe, expect, it } from 'vitest';
import {
  currentPackageStart,
  dueLessons,
  packageStudentIds,
  type OpenEndedLesson,
  type PackageRow,
} from '@/modules/teaching/lessons/auto-held/auto-held.plan';

const NOW = new Date('2026-11-02T12:00:00Z');
const pkg = (starts_on: string, over: Partial<PackageRow> = {}): PackageRow => ({
  student_id: 's1',
  starts_on,
  status: 'active',
  cancel_kind: null,
  ...over,
});
const lesson = (
  ends_at: string,
  students = ['s1'],
  over: Partial<OpenEndedLesson> = {},
): OpenEndedLesson => ({
  id: `l-${ends_at}`,
  status: 'scheduled',
  ends_at,
  lesson_students: students.map((student_id) => ({
    ...{ student_id, counted: true },
    student: { tz: 'Asia/Riyadh' },
  })),
  ...over,
});

const stopped = (student_id: string) =>
  pkg('2026-10-20', { student_id, status: 'cancelled', cancel_kind: 'stopped' });

const NONE: ReadonlySet<string> = new Set();

describe('a lesson two students share (R-SCH-13)', () => {
  const due = (shared: OpenEndedLesson, packages: PackageRow[]) =>
    dueLessons({ lessons: [shared], packages, heldSeats: NONE, now: NOW }).length;
  const shared = lesson('2026-10-31T10:00:00Z', ['s1', 's2']);
  const later = pkg('2026-11-01', { student_id: 's2' });

  it("a stopped package of one never holds up the other's lesson", () => {
    expect(due(shared, [pkg('2026-09-01'), stopped('s2')])).toBe(1);
    expect(due(shared, [stopped('s1'), stopped('s2')])).toBe(0);
  });

  it('a free place asks nothing of a package, and its package is not read', () => {
    expect(due(shared, [pkg('2026-09-01'), later])).toBe(0);
    const [first, second] = shared.lesson_students;
    const places = [first, second && { ...second, counted: false }].filter((p) => p !== undefined);
    const free = { ...shared, lesson_students: places };
    expect(due(free, [pkg('2026-09-01'), later])).toBe(1);
    expect(packageStudentIds([free])).toEqual(['s1']);
  });
});

describe('currentPackageStart', () => {
  const who = { studentId: 's1', tz: 'Asia/Riyadh', at: NOW };

  it('the latest started package, at local midnight in the student’s zone', () => {
    const rows = [pkg('2026-09-01'), pkg('2026-10-20')];
    expect(currentPackageStart(rows, who)).toEqual(new Date('2026-10-19T21:00:00Z'));
  });

  it('ignores cancelled packages, packages still to come and other students', () => {
    const rows = [
      pkg('2026-09-01'),
      pkg('2026-10-25', { status: 'cancelled' }),
      pkg('2026-11-10'),
      pkg('2026-10-30', { student_id: 's2' }),
    ];
    expect(currentPackageStart(rows, who)).toEqual(new Date('2026-08-31T21:00:00Z'));
  });

  it('a stopped course as the current package: nothing is ever closed onto it', () => {
    const rows = [pkg('2026-09-01'), pkg('2026-10-20', { status: 'cancelled', cancel_kind: 'stopped' })];
    expect(currentPackageStart(rows, who)?.getTime()).toBe(8.64e15);
    const lessons = [lesson('2026-10-31T10:00:00Z')];
    expect(dueLessons({ lessons, packages: rows, heldSeats: NONE, now: NOW })).toEqual([]);
  });

  it('an unused-cancelled package is ignored; the one before it is current', () => {
    const rows = [pkg('2026-09-01'), pkg('2026-10-20', { status: 'cancelled', cancel_kind: 'unused' })];
    expect(currentPackageStart(rows, who)).toEqual(new Date('2026-08-31T21:00:00Z'));
  });

  it('null without a package (a trial student)', () => {
    expect(currentPackageStart([], who)).toBeNull();
  });
});

describe('dueLessons', () => {
  it('keeps lessons in the window that end after the current package started', () => {
    const lessons = [
      lesson('2026-10-25T10:00:00Z'),
      lesson('2026-10-31T10:00:00Z'),
      lesson('2026-11-02T11:45:00Z'),
    ];
    const due = dueLessons({ lessons, packages: [pkg('2026-10-28')], heldSeats: NONE, now: NOW });
    expect(due.map((l) => l.ends_at)).toEqual(['2026-10-31T10:00:00Z']);
  });

  it('a group lesson waits for every student’s package start; a trial (no package) only for the window', () => {
    const group = lesson('2026-10-30T10:00:00Z', ['s1', 's2']);
    const packages = [pkg('2026-10-01'), pkg('2026-11-01', { student_id: 's2' })];
    expect(dueLessons({ lessons: [group], packages, heldSeats: NONE, now: NOW })).toEqual([]);
    expect(
      dueLessons({ lessons: [lesson('2026-10-30T10:00:00Z', ['t1'])], packages, heldSeats: NONE, now: NOW }),
    ).toHaveLength(1);
  });

  it('never a cancelled or excused lesson, even inside the window', () => {
    const closed = [
      lesson('2026-10-31T10:00:00Z', ['s1'], { status: 'cancelled_by_teacher' }),
      lesson('2026-10-31T11:00:00Z', ['s1'], { status: 'excused' }),
    ];
    expect(dueLessons({ lessons: closed, packages: [], heldSeats: NONE, now: NOW })).toEqual([]);
  });

  it('packageStudentIds: every student once', () => {
    expect(packageStudentIds([lesson('a', ['s1', 's2']), lesson('b', ['s2'])])).toEqual(['s1', 's2']);
  });

  it('a group course: held in its room → due, whenever its children’s packages began', () => {
    const seat = { ...lesson('2026-11-01T10:00:00Z', ['s1']), rule: { counted_on: 'seat' } };
    const due = (held: string[]) =>
      dueLessons({
        lessons: [seat],
        packages: [pkg('2026-11-02')],
        heldSeats: new Set(held),
        now: NOW,
      });
    expect(due([seat.id])).toEqual([seat]);
    expect(due([])).toEqual([]);
    expect(packageStudentIds([seat])).toEqual([]);
  });
});
