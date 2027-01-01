import type { ChannelCard } from '@ab/shared';

/** A card row: sender_role 'system', no sender (migration 20261218000210). */
export interface NewChannelCard {
  channel_id: string;
  sender_profile_id: null;
  sender_role: 'system';
  kind: 'card';
  card: ChannelCard;
  body: string;
}

/** `body`: the plain text an app that cannot draw cards shows instead. */
export interface CardPost {
  lessonId: string;
  card: ChannelCard;
  body: string;
}

export interface StudentsCardPost {
  studentIds: readonly string[];
  card: ChannelCard;
  body: string;
}

/** The card fields a repeat is recognised by (its type and the lesson or meeting id). */
export type CardMatch = Readonly<Record<string, string>>;

/** A meeting invite for some students: a repeat is the same meeting's invite. */
export interface InviteCardPost {
  studentIds: readonly string[];
  card: Extract<ChannelCard, { type: 'meeting_invite' }>;
  body: string;
}

/** An invite card's new values, for the students whose chats hold it. */
export type InviteCardSave = Omit<InviteCardPost, 'body'>;

/** A meeting's start now and every student ever invited to it. */
export interface InvitedStudents {
  starts_at: string | null;
  studentIds: string[];
}

/** A student invitee of a meeting and when it starts (null: an instant meeting). */
export interface StudentInvitee {
  student_id: string;
  meeting_id: string;
  starts_at: string | null;
}
