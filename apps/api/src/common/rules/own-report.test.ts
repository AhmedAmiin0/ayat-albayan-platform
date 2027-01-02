import { describe, expect, it } from 'vitest';
import { comesBack, notToldYet, waitsForOwnReport } from './own-report';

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
