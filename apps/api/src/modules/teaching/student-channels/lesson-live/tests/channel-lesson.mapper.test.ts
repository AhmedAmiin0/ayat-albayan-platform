import { describe, expect, it } from 'vitest';
import {
  firstRunning,
  runningOf,
  teacherRunning,
  windowView,
} from '@/modules/teaching/student-channels/lesson-live/channel-lesson.mapper';
import { at, L1, L2, NOW, on, person, room, S1, S2 } from './channel-lesson.fakes';

const lesson = (id: string, starts: string, ends: string) => ({
  id,
  starts_at: starts,
  ends_at: ends,
  room_opened_at: null,
});

describe('windowView', () => {
  const today = lesson(L1, '2026-12-18T10:00:00+00:00', '2026-12-18T10:30:00+00:00');
  const later = lesson(L2, '2026-12-19T10:00:00+00:00', '2026-12-19T10:30:00+00:00');

  it('the lesson open now, with its edges and state', () => {
    expect(windowView([later, today], NOW)).toEqual({
      lesson_id: L1,
      starts_at: today.starts_at,
      ends_at: today.ends_at,
      opens_at: '2026-12-18T09:45:00.000Z',
      closes_at: '2026-12-18T10:30:00.000Z',
      state: 'open',
    });
  });

  it('else the next one, early', () => {
    expect(windowView([today, later], at('2026-12-18T11:00:00Z'))).toMatchObject({
      lesson_id: L2,
      state: 'early',
      opens_at: '2026-12-19T09:45:00.000Z',
    });
  });

  it('null when nothing is ahead', () => {
    expect(windowView([today], at('2026-12-18T10:31:00Z'))).toBeNull();
    expect(windowView([], NOW)).toBeNull();
  });
});

describe('runningOf', () => {
  it('runs from the teacher’s first arrival, inside when the viewer’s side is in the room', () => {
    const late = person({ entered_at: '2026-12-18T10:05:00+00:00', user_id: 'p-x' });
    expect(runningOf(room({ people: [late, person()] }), on(NOW))).toEqual({
      lesson_id: L1,
      started_at: '2026-12-18T10:01:00+00:00',
      ends_at: '2026-12-18T10:30:00+00:00',
      inside: true,
    });
  });

  it('not inside once the viewer left', () => {
    const left = person({ left_at: '2026-12-18T10:08:00+00:00' });
    const run = runningOf(room({ people: [left] }), on(NOW));
    expect(run?.inside).toBe(false);
  });

  it('not running before the teacher came, nor once ended for everyone', () => {
    const link = { student_id: S1, sent_for_student_id: null };
    const student = person({ role: 'guest', user_id: null, link });
    expect(runningOf(room({ people: [student] }), on(NOW))).toBeNull();
    const ended = room({ room_ended_at: '2026-12-18T10:09:00+00:00' });
    expect(runningOf(ended, on(NOW))).toBeNull();
  });

  it('past the end only while someone is still inside', () => {
    const after = at('2026-12-18T10:40:00Z');
    expect(runningOf(room(), on(after))).not.toBeNull();
    const gone = room({ people: [person({ left_at: '2026-12-18T10:31:00+00:00' })] });
    expect(runningOf(gone, on(after))).toBeNull();
    expect(runningOf(gone, on(NOW))).not.toBeNull();
  });
});

describe('firstRunning and teacherRunning', () => {
  const idle = room({ id: L2, people: [] });

  it('the first running lesson of a chat, or null', () => {
    expect(firstRunning([idle, room()], on(NOW))?.lesson_id).toBe(L1);
    expect(firstRunning([idle], on(NOW))).toBeNull();
  });

  it('one row per student of each running lesson, for the chat list', () => {
    const group = room({ students: [S1, S2] });
    const rows = teacherRunning([idle, group], on(NOW));
    expect(rows.map((r) => [r.student_id, r.lesson_id])).toEqual([
      [S1, L1],
      [S2, L1],
    ]);
  });
});
