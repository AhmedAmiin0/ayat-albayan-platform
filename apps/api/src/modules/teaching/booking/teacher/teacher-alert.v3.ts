import {
  lessonAcademyDefault,
  meetingModeOf,
  usesPlatform,
  type AcademyMeetingSwitches,
} from '@ab/schedule';
import { Logger } from '@nestjs/common';
import { lessonRoom, meetLink, type TeacherLessonLinks } from '@/modules/teaching/lesson-links';
import type { AlertV3 } from './teacher-alert.plan';
import type { AlertLessonRow } from './teacher-alert.repo';

// teacher_lesson_v3's and _v4's parts for the new-student alert: each teacher's first lesson of
// the booking with its room ({{6}}), v4's Meet link, its signed tokens and lesson id (the buttons).

const log = new Logger('TeacherAlertV3');

interface AlertV3Deps {
  links: TeacherLessonLinks;
  /** The academy defaults of a teacher whose meeting_mode is null (lessonAcademyDefault). */
  academy: AcademyMeetingSwitches;
  /** The web origin (first of WEB_ORIGIN): '' = no v3 at all. */
  origin: string;
}

/** Each teacher's earliest lesson (the one the alert names). */
function firstPerTeacher(lessons: readonly AlertLessonRow[]): AlertLessonRow[] {
  const sorted = [...lessons].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const seen = new Set<string>();
  return sorted.filter((l) => {
    const id = l.teacher?.id ?? '';
    const fresh = id !== '' && !seen.has(id);
    seen.add(id);
    return fresh;
  });
}

const why = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/**
 * The lesson as every alert version names it: a platform lesson's stored link goes to no message,
 * and it is marked so it never goes as teacher_lesson_v2 (its join button is Meet only).
 */
export function teacherNamed(
  lesson: AlertLessonRow,
  academy: AcademyMeetingSwitches,
): AlertLessonRow {
  const auto = lessonAcademyDefault(lesson.rule?.package, academy);
  const platform = usesPlatform(meetingModeOf(lesson.teacher?.meeting_mode), auto);
  return platform ? { ...lesson, meeting_link: null, platform } : lesson;
}

const roomLesson = (lesson: AlertLessonRow) => ({
  id: lesson.id,
  meeting_link: lesson.meeting_link ?? null,
  meeting_mode: lesson.teacher?.meeting_mode ?? null,
  package: lesson.rule?.package ?? null,
});

async function signed(
  lesson: AlertLessonRow & { teacher: { id: string }; ends_at: string },
  deps: AlertV3Deps,
) {
  try {
    const { id, teacher, ends_at } = lesson;
    return await deps.links.forLesson({ id, teacherId: teacher.id, ends_at });
  } catch (e) {
    log.warn(`teacher_lesson_v3 links failed for lesson ${lesson.id}: ${why(e)}`);
    return null;
  }
}

/** A lesson with a teacher and an end: what the links are signed for. */
const signable = (
  l: AlertLessonRow,
): l is AlertLessonRow & { teacher: { id: string }; ends_at: string } =>
  Boolean(l.teacher && l.ends_at);

async function one(lesson: AlertLessonRow, deps: AlertV3Deps): Promise<AlertV3 | null> {
  const links = signable(lesson) ? await signed(lesson, deps) : null;
  const room = roomLesson(lesson);
  return links
    ? { links, room: lessonRoom(room, deps), stored: meetLink(room, deps.academy) }
    : null;
}

/** Per lesson id; a lesson without its links is absent (the alert then keeps its own template). */
export async function alertV3(
  lessons: readonly AlertLessonRow[],
  deps: AlertV3Deps,
): Promise<Map<string, AlertV3>> {
  if (!deps.origin) return new Map();
  const pairs = await Promise.all(
    firstPerTeacher(lessons).map(async (l) => [l.id, await one(l, deps)] as const),
  );
  return new Map(pairs.flatMap(([id, v3]) => (v3 ? [[id, v3] as const] : [])));
}
