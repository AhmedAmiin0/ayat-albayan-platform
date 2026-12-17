import { describe, expect, it } from 'vitest';
import type { RoomLessonRow, RoomPersonRow } from '@/modules/teaching/student-channels/lesson-live/channel-lesson.types';
import { firstRunning, runningOf, teacherRunning, windowView } from '@/modules/teaching/student-channels/lesson-live/channel-lesson.mapper';

const L1 = '61000000-0000-4000-8000-000000000001';
const L2 = '61000000-0000-4000-8000-000000000002';
const S1 = '52000000-0000-4000-8000-000000000001';
const S2 = '52000000-0000-4000-8000-000000000002';
const at = (iso: string) => new Date(iso);
const lesson = (id: string, starts: string, ends: string) => ({
  id,
  starts_at: starts,
  ends_at: ends,
  room_opened_at: null,
});
const person = (over: Partial<RoomPersonRow> = {}): RoomPersonRow => ({
  role: 'teacher',
  user_id: 'p-t1',
  entered_at: '2026-12-18T10:01:00+00:00',
  left_at: null,
  link: null,
  ...over,
});
const room = (over: Partial<RoomLessonRow> = {}): RoomLessonRow => ({
  id: L1,
  starts_at: '2026-12-18T10:00:00+00:00',
  ends_at: '2026-12-18T10:30:00+00:00',
  room_ended_at: null,
  people: [person()],
  students: [S1],
  ...over,
});
const teacherSide = (p: RoomPersonRow) => p.user_id === 'p-t1';
const NOW = at('2026-12-18T10:10:00Z');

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
    expect(runningOf(room({ people: [late, person()] }), { now: NOW, mine: teacherSide })).toEqual({
      lesson_id: L1,
      started_at: '2026-12-18T10:01:00+00:00',
      ends_at: '2026-12-18T10:30:00+00:00',
      inside: true,
    });
  });

  it('not inside once the viewer left', () => {
    const left = person({ left_at: '2026-12-18T10:08:00+00:00' });
    const run = runningOf(room({ people: [left] }), { now: NOW, mine: teacherSide });
    expect(run?.inside).toBe(false);
  });

  it('not running before the teacher came, nor once ended for everyone', () => {
    const student = person({ role: 'guest', user_id: null, link: { student_id: S1 } });
    expect(runningOf(room({ people: [student] }), { now: NOW, mine: teacherSide })).toBeNull();
    const ended = room({ room_ended_at: '2026-12-18T10:09:00+00:00' });
    expect(runningOf(ended, { now: NOW, mine: teacherSide })).toBeNull();
  });

  it('past the end only while someone is still inside', () => {
    const after = at('2026-12-18T10:40:00Z');
    expect(runningOf(room(), { now: after, mine: teacherSide })).not.toBeNull();
    const gone = room({ people: [person({ left_at: '2026-12-18T10:31:00+00:00' })] });
    expect(runningOf(gone, { now: after, mine: teacherSide })).toBeNull();
    expect(runningOf(gone, { now: NOW, mine: teacherSide })).not.toBeNull();
  });
});

describe('firstRunning and teacherRunning', () => {
  const idle = room({ id: L2, people: [] });

  it('the first running lesson of a chat, or null', () => {
    expect(firstRunning([idle, room()], { now: NOW, mine: teacherSide })?.lesson_id).toBe(L1);
    expect(firstRunning([idle], { now: NOW, mine: teacherSide })).toBeNull();
  });

  it('one row per student of each running lesson, for the chat list', () => {
    const group = room({ students: [S1, S2] });
    const rows = teacherRunning([idle, group], { now: NOW, mine: teacherSide });
    expect(rows.map((r) => [r.student_id, r.lesson_id])).toEqual([
      [S1, L1],
      [S2, L1],
    ]);
  });
});
