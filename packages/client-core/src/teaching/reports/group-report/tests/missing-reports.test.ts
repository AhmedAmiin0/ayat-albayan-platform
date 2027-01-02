import { describe, expect, it } from 'vitest';
import { missingReports, missingReportWords, reportStudentId } from '../missing-reports';

const SENT = { status: 'submitted' } as const;
const DRAFT = { status: 'draft' } as const;
type Report = typeof SENT | typeof DRAFT | null;
const lesson = (...reports: Report[]) => ({
  status: 'completed' as const,
  students: reports.map((report, i) => ({ id: `s-${i + 1}`, report })),
});
const left = (l: Parameters<typeof missingReports>[0]) => missingReports(l).map((s) => s.id);

describe('missingReports: who waits while another student’s report was sent', () => {
  it('0 of 2 sent: nobody is singled out', () => {
    expect(left(lesson(null, DRAFT))).toEqual([]);
  });

  it('1 of 2 sent: the other one, whether a draft exists or not', () => {
    expect(left(lesson(SENT, null))).toEqual(['s-2']);
    expect(left(lesson(DRAFT, SENT))).toEqual(['s-1']);
  });

  it('2 of 2 sent, and one student alone: nobody', () => {
    expect(left(lesson(SENT, SENT))).toEqual([]);
    expect(left(lesson(SENT))).toEqual([]);
    expect(left(lesson(null))).toEqual([]);
  });

  it('a cancelled lesson asks for no report', () => {
    expect(left({ ...lesson(SENT, null), status: 'cancelled_by_teacher' })).toEqual([]);
  });

  it('reportStudentId: the form opens on the first one missing', () => {
    expect(reportStudentId(lesson(SENT, null, null))).toBe('s-2');
    expect(reportStudentId(lesson(null, null))).toBeUndefined();
  });
});

describe('missingReportWords: the lesson’s own words while somebody waits', () => {
  const words = missingReportWords(() => ({
    left: 'left: {names}',
    write: 'write {name}',
    separator: ', ',
  }));
  const named = (...reports: Report[]) => {
    const l = lesson(...reports);
    return { ...l, students: l.students.map((s) => ({ ...s, name: s.id.toUpperCase() })) };
  };

  it('names everybody who waits, and the button the first of them', () => {
    expect(words.left(named(SENT, null, DRAFT))).toBe('left: S-2, S-3');
    expect(words.write(named(SENT, null, DRAFT))).toBe('write S-2');
  });

  it('held: a lesson already counted as held names everybody missing, from 0 of 2 on', () => {
    expect(words.held(named(null, null))).toBe('left: S-1, S-2');
    expect(words.held(named(SENT, null))).toBe('left: S-2');
    expect(words.held(named(SENT, SENT))).toBeNull();
  });

  it('held: one still ahead or under way, one student alone and a cancelled one keep their status', () => {
    expect(words.held({ ...named(null, null), status: 'scheduled' })).toBeNull();
    expect(words.held({ ...named(null, null), status: 'cancelled_by_admin' })).toBeNull();
    expect(words.held(named(null))).toBeNull();
  });

  it('null for 0 of 2 and 2 of 2, so the usual words stay', () => {
    expect(words.left(named(null, null))).toBeNull();
    expect(words.write(named(SENT, SENT))).toBeNull();
  });
});
