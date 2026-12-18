import { describe, expect, it, vi } from 'vitest';
import {
  firstRunning,
  keptRoomOf,
  runningOf,
  teacherRunning,
} from '@/modules/teaching/student-channels/lesson-live/channel-lesson.mapper';
import type { BackTest } from '@/modules/teaching/student-channels/lesson-live/channel-lesson.types';
import { at, L1, L2, no, NOW, on, person, room, S1, S2, yes } from './channel-lesson.fakes';

// Installed clients reject unknown keys, so a refused way back is an omitted lesson, never a field.
const KEYS = ['lesson_id', 'started_at', 'ends_at', 'inside'];

describe('past the end, the running lesson is shown only to someone the classroom lets back', () => {
  const after = at('2026-12-18T10:40:00Z');

  it('within the lesson time it shows and the rejoin rule is never asked', () => {
    const asked = vi.fn<BackTest>(() => false);
    expect(runningOf(room(), on(NOW, asked))).toMatchObject({ lesson_id: L1 });
    expect(runningOf(room(), on(at('2026-12-18T10:30:00Z'), asked))).toMatchObject({ lesson_id: L1 });
    expect(asked).not.toHaveBeenCalled();
  });

  it('past the end: omitted when the rule refuses, the same answer as before when it lets back', () => {
    expect(runningOf(room(), on(after, no))).toBeNull();
    expect(Object.keys(runningOf(room(), on(after, yes)) ?? {})).toEqual(KEYS);
  });

  it('the rule is asked with the lesson and the clock', () => {
    const asked = vi.fn<BackTest>(() => true);
    const lesson = room();
    runningOf(lesson, on(after, asked));
    expect(asked).toHaveBeenCalledWith(lesson, after);
  });

  it('the chat banner moves on to a lesson the viewer may join, else shows none', () => {
    const other = room({ id: L2 });
    const onlyL2 = on(after, (l) => l.id === L2);
    expect(firstRunning([room(), other], onlyL2)).toMatchObject({ lesson_id: L2 });
    expect(firstRunning([room(), other], on(after, no))).toBeNull();
  });

  it('the chat list leaves out every row of a refused lesson; kept rows carry no new key', () => {
    const lesson = room({ students: [S1, S2] });
    expect(teacherRunning([lesson], on(after, no))).toEqual([]);
    const rows = teacherRunning([lesson], on(after, yes));
    expect(rows.map((r) => Object.keys(r))).toEqual([
      [...KEYS, 'student_id'],
      [...KEYS, 'student_id'],
    ]);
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
