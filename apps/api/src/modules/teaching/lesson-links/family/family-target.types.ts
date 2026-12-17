import type { LessonStatus } from '@ab/catalog';
import type { FamilyJoinState } from '@ab/shared';
import type { FamilyWay } from './family-way.schemas';

/** The lesson as the family join reads it; `meeting_link` is already the effective external one. */
export interface FamilyLesson {
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  meeting_link: string | null;
  /** teachers.meeting_mode: null = the academy default. */
  meeting_mode: string | null;
}

/** What decides whether a family joins our classroom instead of the stored link. */
export interface FamilyRoomInput {
  /** teachers.meeting_mode: null = the academy default. */
  meetingMode: string | null | undefined;
  /** settings.meeting_link_auto. */
  auto: boolean;
  /** settings.family_meetings_in_app. */
  inApp: boolean;
  /** LiveKit configured. */
  classroom: boolean;
}

export interface FamilyTargetContext {
  /** settings.meeting_link_auto. */
  auto: boolean;
  /** settings.family_meetings_in_app: off keeps families on the stored link (docs/71 Part 3). */
  inApp: boolean;
  /** LiveKit configured: without it our classroom cannot open. */
  classroom: boolean;
  now: Date;
}

/**
 * `link`: the usable stored link, also the classroom's backup when signing its link fails; the
 * caller hands it out only while open.
 */
export interface FamilyTarget {
  state: FamilyJoinState;
  opens_at: string;
  way: FamilyWay;
  link: string | null;
}
