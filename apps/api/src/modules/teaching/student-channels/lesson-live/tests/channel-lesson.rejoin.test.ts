import { describe, expect, it, vi } from 'vitest';
import {
  keptRoomOf,
  runningOf,
  teacherRunning,
} from '@/modules/teaching/student-channels/lesson-live/channel-lesson.mapper';
import type { BackTest } from '@/modules/teaching/student-channels/lesson-live/channel-lesson.types';
import { at, L1, no, NOW, on, person, room, S1, S2, yes } from './channel-lesson.fakes';

describe('can_join: past the end, only someone the classroom lets back', () => {
  const after = at('2026-12-18T10:40:00Z');

  it('within the lesson time the way in stays and the rejoin rule is never asked', () => {
    const asked = vi.fn<BackTest>(() => false);
    expect(runningOf(room(), on(NOW, asked))).not.toHaveProperty('can_join');
    expect(runningOf(room(), on(at('2026-12-18T10:30:00Z'), asked))).not.toHaveProperty('can_join');
    expect(asked).not.toHaveBeenCalled();
  });

  it('past the end: can_join false when the rule refuses, absent when it lets them back', () => {
    expect(runningOf(room(), on(after, no))).toMatchObject({ lesson_id: L1, can_join: false });
    expect(runningOf(room(), on(after, yes))).not.toHaveProperty('can_join');
  });

  it('the rule is asked with the lesson and the clock', () => {
    const asked = vi.fn<BackTest>(() => true);
    const lesson = room();
    runningOf(lesson, on(after, asked));
    expect(asked).toHaveBeenCalledWith(lesson, after);
  });

  it('the chat list rows carry it too', () => {
    const rows = teacherRunning([room({ students: [S1, S2] })], on(after, no));
    expect(rows.map((r) => r.can_join)).toEqual([false, false]);
  });
});

describe('keptRoomOf: the room as the classroom rejoin rule reads it', () => {
  it('everyone who reached the room; a hand-sent link counts as its student', () => {
    const sent = { student_id: null, sent_for_student_id: S1 };
    const guest = person({ role: 'guest', user_id: null, join_link_id: 'jl-1', link: sent });
    const never = person({ role: 'guest', user_id: 'p-x', entered_at: null });
    const gone = person({ left_at: '2026-12-18T10:31:00+00:00' });
    const kept = keptRoomOf(room({ people: [gone, guest, never] }));
    expect(kept.inside).toEqual([{ role: 'guest', link: { student_id: S1 } }]);
    expect(kept.entered).toEqual([
      { user_id: 'p-t1', join_link_id: null, student_id: null },
      { user_id: null, join_link_id: 'jl-1', student_id: S1 },
    ]);
    expect([kept.id, kept.status, kept.ends_at]).toEqual([L1, 'scheduled', room().ends_at]);
  });
});
