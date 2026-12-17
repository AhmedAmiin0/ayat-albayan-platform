import { isClosedLesson, lessonRoomName, roomClosesAt, roomEnded } from '@ab/schedule';
import type { Inside, InsideRow, KeepAt, RoomLesson, RoomLessonRow } from './kept-rooms.types';
import type { OwnedRoom } from './max-duration.rule';

const isTeacher = (p: Inside): boolean => p.role === 'teacher';

/** A guest link without a student is not the student's side (docs/72 Part 7 item 3). */
const byStudentLink = (p: Inside): boolean =>
  p.role === 'guest' && typeof p.link?.student_id === 'string';

const isGuardian = (p: Inside): boolean => p.role === 'guardian';

const teacherIn = (l: RoomLesson): boolean => l.inside.some(isTeacher);

const studentIn = (l: RoomLesson): boolean =>
  l.inside.some((p) => byStudentLink(p) || isGuardian(p));

const held = (l: RoomLesson): boolean => !roomEnded(l) && !isClosedLesson(l.status);

/** A forgotten open tab must not keep a room alive forever: the classroom window caps it. */
const beforeCap = (l: RoomLesson, at: KeepAt): boolean =>
  at.now.getTime() <= Date.parse(roomClosesAt(l, at.win));

const inUse = (l: RoomLesson, at: KeepAt): boolean =>
  held(l) && beforeCap(l, at) && teacherIn(l) && studentIn(l);

/** Past ends_at: the lesson window (docs/72 Part 7 item 3) has closed. */
export const pastEnd = (l: { ends_at: string }, at: Pick<KeepAt, 'now'>): boolean =>
  at.now.getTime() > Date.parse(l.ends_at);

const afterEndKept = (l: RoomLesson, at: KeepAt): boolean =>
  pastEnd(l, at) && held(l) && beforeCap(l, at);

/**
 * A side whose connection dropped after the end may join again while the other side keeps the
 * room, up to the classroom window close: the teacher while a student is inside...
 */
export const teacherMayRejoin = (l: RoomLesson, at: KeepAt): boolean =>
  afterEndKept(l, at) && studentIn(l);

/** ...and the student side (their link, a guardian) while the teacher is inside. */
export const studentMayRejoin = (l: RoomLesson, at: KeepAt): boolean =>
  afterEndKept(l, at) && teacherIn(l);

/**
 * The lesson rooms the max-duration sweep leaves open this run: their teacher and a student are
 * still talking. Every other due room closes as before, so one side alone or an empty room keeps
 * the meeting_max_minutes limit.
 */
export const keptRooms = (lessons: readonly RoomLesson[], at: KeepAt): Set<string> =>
  new Set(lessons.filter((l) => inUse(l, at)).map((l) => lessonRoomName(l.id)));

export const lessonIdsOf = (rooms: readonly OwnedRoom[]): string[] =>
  rooms.flatMap((r) => (r.target.kind === 'lesson' ? [r.target.id] : []));

export const withInside = (
  lessons: readonly RoomLessonRow[],
  inside: readonly InsideRow[],
): RoomLesson[] =>
  lessons.map((l) => ({
    ...l,
    inside: inside.filter((p) => p.lesson_id === l.id).map(({ role, link }) => ({ role, link })),
  }));
