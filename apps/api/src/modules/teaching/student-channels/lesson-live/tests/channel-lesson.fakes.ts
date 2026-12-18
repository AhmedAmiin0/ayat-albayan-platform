import type {
  BackTest,
  RoomLessonRow,
  RoomPersonRow,
} from '@/modules/teaching/student-channels/lesson-live/channel-lesson.types';

// Test helper (not a test): a lesson room and its people as the channel's live read gives them.

export const L1 = '61000000-0000-4000-8000-000000000001';
export const L2 = '61000000-0000-4000-8000-000000000002';
export const S1 = '52000000-0000-4000-8000-000000000001';
export const S2 = '52000000-0000-4000-8000-000000000002';
export const at = (iso: string) => new Date(iso);

/** The teacher's login, in the room since 10:01. */
export const person = (over: Partial<RoomPersonRow> = {}): RoomPersonRow => ({
  role: 'teacher',
  user_id: 'p-t1',
  join_link_id: null,
  entered_at: '2026-12-18T10:01:00+00:00',
  left_at: null,
  link: null,
  ...over,
});

/** A 10:00 to 10:30 lesson of S1 with its teacher inside. */
export const room = (over: Partial<RoomLessonRow> = {}): RoomLessonRow => ({
  id: L1,
  starts_at: '2026-12-18T10:00:00+00:00',
  ends_at: '2026-12-18T10:30:00+00:00',
  status: 'scheduled',
  room_ended_at: null,
  people: [person()],
  students: [S1],
  ...over,
});

const teacherSide = (p: RoomPersonRow) => p.user_id === 'p-t1';
export const NOW = at('2026-12-18T10:10:00Z');

/** Whether the classroom lets the viewer back after the end (its rule, decided elsewhere). */
export const yes: BackTest = () => true;
export const no: BackTest = () => false;
export const on = (now: Date, back = yes) => ({ now, mine: teacherSide, back });
