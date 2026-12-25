import { describe, expect, it } from 'vitest';
import { heldSeats, seatIdsOf } from '@/modules/teaching/lessons/auto-held/seat';
import { aVisit, bothIn } from '@/modules/teaching/lessons/auto-held/seat/testing';

const lesson = (id: string, counted_on = 'seat', time_edited_at: string | null = null) => ({
  id,
  rule: { counted_on },
  time_edited_at,
});

describe('heldSeats: which group lessons took place', () => {
  it('asks only for the lessons of a group course', () => {
    const lessons = [lesson('g'), lesson('p', 'package'), { id: 'no-rule', rule: null }];
    expect(seatIdsOf(lessons)).toEqual(['g']);
  });

  it('counts each room by itself', () => {
    const teacherOnly = aVisit('b', { role: 'teacher', link: null });
    const visits = [...bothIn('a'), teacherOnly, aVisit('c')];
    expect([...heldSeats([lesson('a'), lesson('b'), lesson('c')], visits)]).toEqual(['a']);
  });

  it('a private lesson is never settled by its room', () => {
    expect(heldSeats([lesson('p', 'package')], bothIn('p')).size).toBe(0);
  });

  it('a link the office sent for the child is the child’s; one for nobody is nobody’s', () => {
    const [teacher] = bothIn('a');
    const sent = aVisit('a', { link: { student_id: null, sent_for_student_id: 'kid' } });
    const open = aVisit('a', { link: { student_id: null, sent_for_student_id: null } });
    const of = (child: typeof sent) => heldSeats([lesson('a')], teacher ? [teacher, child] : []);
    expect(of(sent).has('a')).toBe(true);
    expect(of(open).has('a')).toBe(false);
  });

  it('someone in a role this build does not know is nobody, and stops no other lesson', () => {
    const [teacher, child] = bothIn('a');
    const unknown = aVisit('a', { role: 'someone_new' });
    const seen = [teacher, unknown].flatMap((v) => (v ? [v] : []));
    expect(heldSeats([lesson('a'), lesson('b')], [...seen, ...bothIn('b')])).toEqual(new Set(['b']));
    expect(heldSeats([lesson('a')], [...seen, ...(child ? [child] : [])]).size).toBe(1);
  });

  it('after the lesson was moved, a visit that was over before says nothing about it', () => {
    const moved = (at: string) => [lesson('a', 'seat', at)];
    expect(heldSeats(moved('2026-11-04T10:00:01Z'), bothIn('a')).size).toBe(0);
    expect(heldSeats(moved('2026-11-04T10:00:00Z'), bothIn('a')).size).toBe(1);
    expect(heldSeats(moved('2026-11-04T09:00:00Z'), bothIn('a')).size).toBe(1);
    const inside = bothIn('a').map((v) => ({ ...v, left_at: null }));
    expect(heldSeats(moved('2026-11-04T10:00:01Z'), inside).size).toBe(1);
  });
});
