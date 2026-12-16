import { MARK_KINDS } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import type { MushafSender, MushafState } from '../../model';
import type { MushafStore } from '../../store';
import { aClassroom } from '../../testing/mushaf-classroom';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';

const GUARDIAN: MushafSender = { identity: 'guardian-1', role: null };
const snapshot = (m: MushafStore): MushafState => m.state.getState();
/** What a sync carries: everything but pointers, the last mark and the viewer's own page. */
const data = (s: MushafState) => ({
  open: s.open,
  page: s.page,
  follow: s.follow,
  studentPerm: s.studentPerm,
  marks: s.marks,
  shades: s.shades,
});

describe('mushaf sync: late joiners', () => {
  it('a late joiner after 200 marks gets them all in few chunks and matches the teacher', () => {
    const { join, room } = aClassroom();
    const teacher = join(TEACHER);
    teacher.open(40);
    teacher.setFollow(true);
    teacher.setStudentPerm(true);
    Array.from({ length: 200 }, (_, i) =>
      teacher.mark(`2:${(i % 100) + 1}:${Math.floor(i / 100) + 1}`, MARK_KINDS[i % 3] ?? 'note'),
    );
    teacher.shade('2:255', true);
    const before = room.stats().packets;
    const started = performance.now();
    const late = join(STUDENT);
    const took = performance.now() - started;
    const chunks = room.stats().packets - before - 1;
    expect(chunks).toBeGreaterThanOrEqual(1);
    expect(chunks).toBeLessThanOrEqual(2);
    expect(took).toBeLessThan(1000);
    expect(data(snapshot(late))).toEqual(data(snapshot(teacher)));
    expect(Object.keys(snapshot(late).marks)).toHaveLength(200);
  });

  it('a late guardian sees the marks too, and the answer goes only to the asker', () => {
    const { join } = aClassroom();
    const teacher = join(TEACHER);
    const student = join(STUDENT);
    teacher.mark('2:1:1', 'note');
    student.receive({ t: 'mark', w: '2:1:2', k: 'note' }, TEACHER);
    const guardian = join(GUARDIAN);
    expect(snapshot(guardian).marks).toEqual({ '2:1:1': 'note' });
    expect(snapshot(student).marks).toEqual({ '2:1:1': 'note', '2:1:2': 'note' });
  });
});
