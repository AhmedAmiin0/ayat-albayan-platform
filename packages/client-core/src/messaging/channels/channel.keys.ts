import { pathKey } from '../../core/keys';
import { channelKey, portalUnreadPath, type ChannelAudience } from './channels';
import type { ChannelRef } from './channels.types';
import { channelPresenceKey } from './presence-live';

type Key = readonly unknown[];

const TEACHER_LIST = ['channel', 'teacher', 'list'] as const;

/** Where each reader sees, outside the chat, that a message came: a list or an unread count. */
const TOLD_BY: Readonly<Record<ChannelAudience, (studentId: string) => readonly Key[]>> = {
  teacher: () => [TEACHER_LIST],
  portal: (studentId) => [pathKey(portalUnreadPath(studentId))],
  sales: () => [],
  admin: () => [],
};

// A message's read list sits under its chat, so a refresh of the chat reaches it. The teacher's
// chats list is its own root: a read or a send refreshes it without touching an open thread.
export const channelKeys = {
  teacherList: TEACHER_LIST,
  reads: (ref: ChannelRef, messageId: string | null): Key => [
    ...channelKey(ref.audience, ref.studentId),
    'reads',
    messageId,
  ],
  /** What a message that has just arrived makes stale. */
  newMessage: (ref: ChannelRef): readonly Key[] => [
    channelKey(ref.audience, ref.studentId),
    ...TOLD_BY[ref.audience](ref.studentId),
  ],
  presence: (ref: ChannelRef, at: number): Key => [
    ...channelPresenceKey(ref.audience, ref.studentId),
    at,
  ],
};
