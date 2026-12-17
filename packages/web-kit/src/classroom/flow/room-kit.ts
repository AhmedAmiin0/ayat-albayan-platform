import type { ReactNode } from 'react';
import { ROOM_VARIANTS, type RoomFeatures } from './room-variant';
import type { AppSide as RoomVariant } from '@ab/catalog';
import type { MushafRoomOptions } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

/** What the page that opened the room knows about the lesson (the portal card; staff: nothing). */
export interface RoomContext {
  title: string;
  subtitle?: string | undefined;
  /** The countdown to the start. */
  waiting?: ReactNode;
  /** Who is in the room now. */
  presence?: ReactNode;
}

/** The family's in-room chat is the student channel; `locked` on a trial (join.chat false). */
export interface RoomChatSlot {
  unread: number;
  locked: boolean;
  body: ReactNode;
}

/** The room's variant and what its page passed in. */
export interface RoomKit {
  variant: RoomVariant;
  features: RoomFeatures;
  context: RoomContext | null;
  chat: RoomChatSlot | null;
  /** The shared mushaf page: off unless the page passes the admin switch. */
  mushaf: MushafRoomOptions;
}

export interface RoomKitInput {
  variant?: RoomVariant | undefined;
  context?: RoomContext | undefined;
  chat?: RoomChatSlot | null | undefined;
  mushaf?: MushafRoomOptions | undefined;
}

const MUSHAF_OFF: MushafRoomOptions = { enabled: false };

export function roomKit({ variant = 'staff', context, chat, mushaf }: RoomKitInput): RoomKit {
  const features = ROOM_VARIANTS[variant];
  return {
    variant,
    features,
    context: context ?? null,
    chat: chat ?? null,
    mushaf: mushaf ?? MUSHAF_OFF,
  };
}

export const STAFF_KIT: RoomKit = roomKit({});
