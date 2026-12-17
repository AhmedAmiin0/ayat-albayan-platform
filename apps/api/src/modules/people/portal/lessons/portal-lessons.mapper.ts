import type { PortalLesson, PortalWayIn } from '@ab/shared';
import { isOpenLesson, joinWindow, type JoinWindowConfig } from '@ab/schedule';
import { familyInClassroom } from '@/modules/teaching/lesson-links';
import type { PortalLessonRow } from './portal-lessons.repo';

interface WayContext {
  /** settings.meeting_link_auto: the academy default for a teacher whose meeting_mode is null. */
  academyAuto: boolean;
  /** settings.family_meetings_in_app: off keeps families on the stored link (docs/71 Part 3). */
  inApp: boolean;
  /** students.meeting_link_override of the caller's student. */
  override: string | null;
  /** LIVEKIT_* configured: without it our classroom cannot open. */
  classroom: boolean;
  win: JoinWindowConfig;
  now: Date;
}

/**
 * The external link of a lesson: the student's own override on a one-student lesson (the link the
 * booking copies first for that student), else the lesson's own link. Trimmed; blank = none.
 */
export function externalLink(row: PortalLessonRow, override: string | null): string | null {
  const own = row.lesson_students.length === 1 ? override?.trim() : '';
  return own || row.meeting_link?.trim() || null;
}

type WayInput = Pick<WayContext, 'academyAuto' | 'inApp' | 'override' | 'classroom'>;

const inClassroom = (row: PortalLessonRow, ctx: WayInput): boolean =>
  familyInClassroom({ ...ctx, auto: ctx.academyAuto, meetingMode: row.teacher?.meeting_mode });

/** The first matching way wins; none matching is 'none'. */
const WAYS: readonly (readonly [PortalWayIn, (row: PortalLessonRow, ctx: WayInput) => boolean])[] = [
  ['classroom', inClassroom],
  ['external', (row, ctx) => externalLink(row, ctx.override) !== null],
];

/** The join route's rule (familyTarget): our classroom only via familyInClassroom, else the link. */
export function wayIn(row: PortalLessonRow, ctx: WayInput): PortalWayIn {
  return WAYS.find(([, applies]) => applies(row, ctx))?.[0] ?? 'none';
}

/** Whitelist: time, status, the teacher's display names, the way in. The URL only while the room is open. */
export function toPortalLesson(row: PortalLessonRow, ctx: WayContext): PortalLesson {
  const window = joinWindow(row, ctx.now, ctx.win);
  const way = isOpenLesson(row.status) ? wayIn(row, ctx) : 'none';
  const open = window.state === 'open' && way === 'external';
  return {
    id: row.id,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    teacher: { display_name_ar: row.teacher?.display_name_ar ?? '', display_name_en: row.teacher?.display_name_en ?? null },
    way_in: way,
    meeting_url: open ? externalLink(row, ctx.override) : null,
    window,
  };
}
