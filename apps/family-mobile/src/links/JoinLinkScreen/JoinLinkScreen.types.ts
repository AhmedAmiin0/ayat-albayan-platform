import type { MeetingLink } from '@ab/shared';

export interface JoinLinkScreenView {
  /** Null for a lesson's link. */
  link: MeetingLink | null;
}
