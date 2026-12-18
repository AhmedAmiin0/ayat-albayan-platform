import type { ReactNode } from 'react';
import { ROOM_VARIANTS, type RoomFeatures } from './room-variant';
import type { AppSide as RoomVariant } from '@ab/catalog';
import type { BookRoomOptions } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import type { MushafRoomOptions } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
import type { VideoRoomOptions } from '@ab/web-kit/classroom/room/video/room-video.types';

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
  /** The lesson's books (docs/74): off unless the page passes the admin switch. */
  books: BookRoomOptions;
  /** The watch-together video: off unless the page passes the admin switch. */
  video: VideoRoomOptions;
}

export interface RoomKitInput {
  variant?: RoomVariant | undefined;
  context?: RoomContext | undefined;
  chat?: RoomChatSlot | null | undefined;
  mushaf?: MushafRoomOptions | undefined;
  books?: BookRoomOptions | undefined;
  video?: VideoRoomOptions | undefined;
}

const MUSHAF_OFF: MushafRoomOptions = { enabled: false };
const BOOKS_OFF: BookRoomOptions = { enabled: false };
const VIDEO_OFF: VideoRoomOptions = { enabled: false };

/** The room's sharing tools: each stays off unless the page passed its admin switch. */
const sharedOf = ({ mushaf, books, video }: RoomKitInput) => ({
  mushaf: mushaf ?? MUSHAF_OFF,
  books: books ?? BOOKS_OFF,
  video: video ?? VIDEO_OFF,
});

export function roomKit(input: RoomKitInput): RoomKit {
  const { variant = 'staff', context, chat } = input;
  const features = ROOM_VARIANTS[variant];
  return { variant, features, context: context ?? null, chat: chat ?? null, ...sharedOf(input) };
}

export const STAFF_KIT: RoomKit = roomKit({});
