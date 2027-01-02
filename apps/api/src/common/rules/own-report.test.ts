import { describe, expect, it } from 'vitest';
import { comesBack, notToldYet, staffKind, waitsForOwnReport } from './own-report';

const of = (...guardians: string[]) => guardians.map((g) => ({ student: { guardian_id: g } }));

describe('waitsForOwnReport: who is told of a lesson by their own report alone', () => {
  it('one child, and brothers and sisters of one guardian: no', () => {
    expect(waitsForOwnReport(null, of('a'))).toBe(false);
    expect(waitsForOwnReport({ counted_on: 'package' }, of('a', 'a', 'a'))).toBe(false);
  });

  it('children of two families on a package, also when two of them are siblings: yes', () => {
    expect(waitsForOwnReport(null, of('a', 'b'))).toBe(true);
    expect(waitsForOwnReport({ counted_on: 'package' }, of('a', 'a', 'b'))).toBe(true);
  });

  it('a group course: yes, whoever is on it', () => {
    expect(waitsForOwnReport({ counted_on: 'seat' }, of('a'))).toBe(true);
  });
});

describe('notToldYet: what the status of a past lesson says of a child without a report', () => {
  const seen = (...rows: [guardian: string, attendance: 'late' | null][]) =>
    rows.map(([guardian_id, attendance]) => ({ attendance, student: { guardian_id } }));
  const nobody = seen(['a', null], ['b', null]);
  const oneTold = seen(['a', null], ['b', 'late']);

  it('two families on a package: nothing once the other child was told of, else the status', () => {
    expect(notToldYet(null, oneTold)).toBe(true);
    expect(notToldYet(null, nobody)).toBe(false);
  });

  it('siblings: always the status; a group course: never', () => {
    expect(notToldYet(null, seen(['a', null], ['a', 'late']))).toBe(false);
    expect(notToldYet({ counted_on: 'seat' }, nobody)).toBe(true);
  });
});

describe('comesBack: the room again, after the other family’s report closed the lesson', () => {
  const child = (student_id: string, guardian_id: string, attendance: 'on_time' | null) => ({
    student_id,
    attendance,
    student: { guardian_id },
  });
  const [told, waiting] = [child('s1', 'a', 'on_time'), child('s2', 'b', null)];
  const held = { status: 'completed' as const, rule: null, children: [told, waiting] };

  it('the child without a report: yes; the one whose report was sent: no', () => {
    expect([comesBack(held, 's2'), comesBack(held, 's1')]).toEqual([true, false]);
  });

  it('nobody else: a stranger, one child alone, siblings, a group course, another status', () => {
    const sister = child('s2', 'a', null);
    expect(comesBack(held, 's9')).toBe(false);
    expect(comesBack({ ...held, children: [waiting] }, 's2')).toBe(false);
    expect(comesBack({ ...held, children: [told, sister] }, 's2')).toBe(false);
    expect(comesBack({ ...held, rule: { counted_on: 'seat' } }, 's2')).toBe(false);
    expect(comesBack({ ...held, status: 'cancelled_by_admin' }, 's2')).toBe(false);
  });
});

describe('staffKind: what the office reads of one child on a past lesson', () => {
  const seat = (guardian_id: string, attendance: 'late' | null) => ({
    attendance,
    student: { guardian_id },
  });
  const told = [seat('a', null), seat('b', 'late')];
  const lesson = { status: 'completed' as const, everybody: told };

  it.each(['completed', 'late', 'no_show', 'excused'] as const)(
    '%s by the other family’s report: unmarked until the own one is sent',
    (status) => {
      expect(staffKind({ ...lesson, status }, null)).toBe('unmarked');
    },
  );

  it('the own attendance always speaks', () => {
    expect(staffKind(lesson, 'absent')).toBe('absent');
    expect(staffKind(lesson, 'on_time')).toBe('present');
  });

  it('closed by itself, one child alone, and siblings: the status speaks as before', () => {
    const closed = [seat('a', null), seat('b', null)];
    expect(staffKind({ ...lesson, everybody: closed }, null)).toBe('present');
    expect(staffKind({ ...lesson, everybody: [seat('a', null)] }, null)).toBe('present');
    const siblings = [seat('a', null), seat('a', 'late')];
    expect(staffKind({ ...lesson, everybody: siblings }, null)).toBe('present');
  });

  it('a cancelled lesson stays cancelled, a moved one has no kind', () => {
    expect(staffKind({ ...lesson, status: 'cancelled_by_admin' }, null)).toBe('cancelled');
    expect(staffKind({ ...lesson, status: 'rescheduled' }, null)).toBeNull();
  });
});
