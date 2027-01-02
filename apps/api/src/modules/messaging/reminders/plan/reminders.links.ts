import { reminderDue } from '@ab/shared';
import {
  lessonAcademyDefault,
  meetingModeOf,
  usesPlatform,
  type AcademyMeetingSwitches,
  type JoinWindowConfig,
} from '@ab/schedule';
import { linkExpiry } from '@/modules/teaching/classroom/join/join-link.token';
import type { QueuedMessage } from '@/modules/messaging/reminders/queued-row';
import { isOpen, type ReminderLesson } from './reminders.plan';

// Which link the reminders carry, per lesson: its teacher's meeting_mode, else that lesson's
// academy default (lessonAcademyDefault: trials have their own switch). Pure, decided when the
// job queues, never written back: lessons.meeting_link keeps the fixed link, so switching back
// restores it.

export interface RoomContext {
  /** The academy switches, read once per tick; each lesson picks its own default. */
  academy: AcademyMeetingSwitches;
  /** LIVEKIT_* configured (env or the database's integration config), read every tick. */
  livekit: boolean;
  /** lesson_join_link approved on Meta: only then can the family get its own link. */
  joinOk: boolean;
  /** The web app's origin (the first of WEB_ORIGIN), the host of /classroom/<id>. */
  origin: string;
}

type ModeLesson = Pick<ReminderLesson, 'teacher' | 'rule'>;
type RoomLesson = ModeLesson & Pick<ReminderLesson, 'meeting_link'>;

/** The lesson is held in our classroom: usesPlatform(its teacher's mode, its academy default). */
export const platformLesson = (lesson: ModeLesson, ctx: RoomContext): boolean =>
  usesPlatform(
    meetingModeOf(lesson.teacher?.meeting_mode),
    lessonAcademyDefault(lesson.rule?.package, ctx.academy),
  );

/**
 * Our classroom instead of the lesson's fixed link: always for a platform lesson once LiveKit is
 * configured; for a static one only without a link, and only once the family's link can go too.
 */
export const roomFor = (lesson: RoomLesson, ctx: RoomContext): boolean =>
  ctx.livekit && (platformLesson(lesson, ctx) || (!lesson.meeting_link && ctx.joinOk));

/** The lesson's room for staff (login required): what the teacher's reminder links to. */
export const classroomUrl = (origin: string, lessonId: string): string => `${origin}/classroom/${lessonId}`;

/** The teacher's report form of the lesson (web /teacher/report/<id>, login required). */
export const teacherReportUrl = (origin: string, lessonId: string): string => `${origin}/teacher/report/${lessonId}`;

/**
 * The lessons as the reminders should name their link. A room lesson gets the classroom page, a
 * host no template button knows, so the guardian's reminder is lesson_reminder_plain (beside or,
 * on a platform lesson, replaced by lesson_join_link: withoutPlain) and the teacher's is
 * teacher_lesson_reminder with the URL in {{2}}. A platform lesson never names its stored link to
 * anyone: our classroom, or without LiveKit no link at all.
 */
export function sentLinks(lessons: readonly ReminderLesson[], ctx: RoomContext): ReminderLesson[] {
  return lessons.map((l) => {
    if (roomFor(l, ctx)) return { ...l, meeting_link: classroomUrl(ctx.origin, l.id) };
    return platformLesson(l, ctx) ? { ...l, meeting_link: null } : l;
  });
}

/** One family link to mint and send: a student of the lesson, to that student's guardian. */
export interface RoomCandidate {
  lessonId: string;
  studentId: string;
  /** {{1}} of lesson_join_link. */
  name: string;
  phone: string;
  guardianId: string;
  dedupKey: string;
  /** The room's close (linkExpiry): the token and its message both die then. */
  expiresAt: string;
  /** The lesson's start and the guardian's tz: {{2}} of lesson_join_link. */
  startsAt: string;
  tz: string;
  /** A platform lesson: this link stands for the family's same-day reminder (withoutPlain). */
  platform: boolean;
}

export interface CandidateTiming {
  now: Date;
  /** lesson_reminder minutes_before: the link goes with the same-day reminder. */
  minutesBefore: number;
  win: JoinWindowConfig;
}

function lessonCandidates(
  lesson: ReminderLesson,
  at: CandidateTiming,
  platform: boolean,
): RoomCandidate[] {
  const startsAt = new Date(lesson.starts_at);
  const expiresAt = linkExpiry(lesson, at.win);
  return lesson.students.flatMap((s) => {
    const g = s.guardian;
    if (!g || !reminderDue({ kind: 'same_day', startsAt, tz: g.tz, minutesBefore: at.minutesBefore, now: at.now })) return [];
    // the key reuses the `lesson_reminder:` prefix on purpose, so edit_lesson_time (migration
    // 175's regex) expires and frees it when the time moves; renaming it means changing that regex too.
    const dedupKey = `lesson_reminder:${lesson.id}:${s.id}:room`;
    return [
      {
        lessonId: lesson.id,
        studentId: s.id,
        name: s.name,
        phone: g.phone_e164,
        guardianId: g.id,
        dedupKey,
        expiresAt,
        startsAt: lesson.starts_at,
        tz: g.tz,
        platform,
      },
    ];
  });
}

/** One per student once the same-day reminder is due, only while the template is approved. */
export function joinCandidates(
  lessons: readonly ReminderLesson[],
  ctx: RoomContext,
  at: CandidateTiming,
): RoomCandidate[] {
  if (!ctx.joinOk) return [];
  return lessons
    .filter((l) => isOpen(l.status) && roomFor(l, ctx))
    .flatMap((l) => lessonCandidates(l, at, platformLesson(l, ctx)));
}

const familyOf = (lessonId: string | null, guardianId: string | null): string =>
  [lessonId, guardianId].join(':');

/**
 * The planned rows once the families' links are queued: a platform lesson's lesson_join_link names
 * the time and our classroom, so that family gets no lesson_reminder_plain beside it. A static
 * lesson's family keeps both.
 */
export function withoutPlain(
  rows: readonly QueuedMessage[],
  links: readonly RoomCandidate[],
): QueuedMessage[] {
  const platform = links.filter((c) => c.platform);
  const families = new Set(platform.map((c) => familyOf(c.lessonId, c.guardianId)));
  const replaced = (r: QueuedMessage): boolean =>
    r.template_key === 'lesson_reminder_plain' && families.has(familyOf(r.lesson_id, r.guardian_id));
  return rows.filter((r) => !replaced(r));
}
