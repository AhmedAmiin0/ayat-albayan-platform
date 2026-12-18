import { isClosedLesson, lessonRoomName, roomClosesAt, roomEnded } from '@ab/schedule';
import type {
  EnteredRow,
  Inside,
  KeepAt,
  LinkStudents,
  PersonRow,
  RejoinAt,
  RoomLesson,
  RoomLessonRow,
  RoomPerson,
} from './kept-rooms.types';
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

const PERSON_KEYS = ['user_id', 'join_link_id', 'student_id'] as const;

/** The same login, the same join link, or a link of the same student. */
const samePerson = (a: RoomPerson, b: RoomPerson): boolean =>
  PERSON_KEYS.some((k) => typeof a[k] === 'string' && a[k] === b[k]);

/** Only someone who reached the room before may come back after the end; never a newcomer. */
const wasInside = (l: RoomLesson, who: RoomPerson): boolean =>
  l.entered.some((p) => samePerson(p, who));

const afterEndKept = (l: RoomLesson, at: RejoinAt): boolean =>
  pastEnd(l, at) && held(l) && beforeCap(l, at) && wasInside(l, at.who);

/**
 * A side whose connection dropped after the end may join again while the other side keeps the
 * room, up to the classroom window close: the teacher while a student is inside...
 */
export const teacherMayRejoin = (l: RoomLesson, at: RejoinAt): boolean =>
  afterEndKept(l, at) && studentIn(l);

/** ...and the student side (their link, a guardian) while the teacher is inside. */
export const studentMayRejoin = (l: RoomLesson, at: RejoinAt): boolean =>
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

/** The student a join link is for: its own row's, else the one a staff send named. */
export const linkStudentOf = (link: LinkStudents | null): string | null =>
  link ? (link.student_id ?? link.sent_for_student_id) : null;

const isIn = (p: PersonRow): boolean => p.left_at === null;

const insideOf = (p: PersonRow): Inside => ({
  role: p.role,
  link: p.link ? { student_id: linkStudentOf(p.link) } : null,
});

const personOf = (p: PersonRow): RoomPerson => ({
  user_id: p.user_id,
  join_link_id: p.join_link_id,
  student_id: linkStudentOf(p.link),
});

/** One lesson with the people who reached its room: those inside now, and all of them. */
export const roomOf = (lesson: RoomLessonRow, people: readonly PersonRow[]): RoomLesson => ({
  ...lesson,
  inside: people.filter(isIn).map(insideOf),
  entered: people.map(personOf),
});

export const withInside = (
  lessons: readonly RoomLessonRow[],
  people: readonly EnteredRow[],
): RoomLesson[] =>
  lessons.map((l) => roomOf(l, people.filter((p) => p.lesson_id === l.id)));
