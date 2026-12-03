import { channelKey } from './channels';
import type { ChannelRef } from './channels.types';
import { channelPresenceKey } from './presence-live';

type Key = readonly unknown[];

// A message's read list sits under its chat, so a refresh of the chat reaches it. The teacher's
// chats list is its own root: a read or a send refreshes it without touching an open thread.
export const channelKeys = {
  teacherList: ['channel', 'teacher', 'list'] as const,
  reads: (ref: ChannelRef, messageId: string | null): Key => [
    ...channelKey(ref.audience, ref.studentId),
    'reads',
    messageId,
  ],
  presence: (ref: ChannelRef, at: number): Key => [
    ...channelPresenceKey(ref.audience, ref.studentId),
    at,
  ],
};
