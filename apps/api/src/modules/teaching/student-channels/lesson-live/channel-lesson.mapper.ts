import { lessonWindow, nextWindowLesson } from '@ab/schedule';
import type { LessonWindowView, RunningLesson, TeacherRunningLesson } from '@ab/shared';
import { roomOf, type RoomLesson } from '@/modules/teaching/classroom';
import type {
  RoomLessonRow,
  RoomPersonRow,
  RunningAt,
  WindowLessonRow,
} from './channel-lesson.types';

// Lesson rows → a chat's call window and running lesson (docs/72 Part 7 items 3, 4). Pure.

export function windowView(
  lessons: readonly WindowLessonRow[],
  now: Date,
): LessonWindowView | null {
  const next = nextWindowLesson(lessons, now);
  if (!next) return null;
  const { state, opens_at, closes_at } = lessonWindow(next, now);
  const { id: lesson_id, starts_at, ends_at } = next;
  return { lesson_id, starts_at, ends_at, opens_at, closes_at, state };
}

const isInside = (p: RoomPersonRow): boolean => p.entered_at !== null && p.left_at === null;

/** The teacher's first arrival is the start: the same instant lesson_room.started marks. */
const teacherArrival = (people: readonly RoomPersonRow[]): string | null =>
  people.flatMap((p) => (p.role === 'teacher' && p.entered_at ? [p.entered_at] : [])).toSorted()[0] ??
  null;

const inTime = (lesson: RoomLessonRow, now: Date): boolean =>
  now.getTime() <= Date.parse(lesson.ends_at);

/** Not ended for everyone, and within its time or with someone still inside. */
const stillOn = (lesson: RoomLessonRow, now: Date): boolean =>
  lesson.room_ended_at === null && (inTime(lesson, now) || lesson.people.some(isInside));

/**
 * Past ends_at only someone the classroom lets back may join (docs/72 Part 7 item 3), so the
 * banner never offers a way in the join would refuse. can_join goes only when false: absent, the
 * way in stands, as for every client that read this answer before the field existed.
 */
const joinable = (lesson: RoomLessonRow, at: RunningAt): boolean =>
  inTime(lesson, at.now) || at.back(lesson, at.now);

export function runningOf(lesson: RoomLessonRow, at: RunningAt): RunningLesson | null {
  const started = teacherArrival(lesson.people);
  if (started === null || !stillOn(lesson, at.now)) return null;
  const inside = lesson.people.some((p) => isInside(p) && at.mine(p));
  const run = { lesson_id: lesson.id, started_at: started, ends_at: lesson.ends_at, inside };
  return joinable(lesson, at) ? run : { ...run, can_join: false };
}

/** The room as the classroom's rejoin rule reads it: everyone who reached it, inside or gone. */
export const keptRoomOf = (lesson: RoomLessonRow): RoomLesson =>
  roomOf(lesson, lesson.people.filter((p) => p.entered_at !== null));

export const firstRunning = (
  lessons: readonly RoomLessonRow[],
  at: RunningAt,
): RunningLesson | null =>
  lessons.map((l) => runningOf(l, at)).find((r) => r !== null) ?? null;

/** One row per student of each running lesson (a group lesson lights every chat it has). */
export const teacherRunning = (
  lessons: readonly RoomLessonRow[],
  at: RunningAt,
): TeacherRunningLesson[] =>
  lessons.flatMap((l) => {
    const run = runningOf(l, at);
    return run ? l.students.map((student_id) => ({ ...run, student_id })) : [];
  });
