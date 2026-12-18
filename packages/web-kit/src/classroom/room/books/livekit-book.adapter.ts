import { bookRoomOver } from '@ab/client-core/books';
import { BOOK_TOPIC, type BookMessage } from '@ab/shared';
import type { ChannelPort } from '@ab/client-core/mushaf';
import { livekitTransport } from '@ab/web-kit/classroom/room/mushaf/livekit-mushaf.adapter';
import type { DataRoom } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

/** The shared book page on the LiveKit data channel, topic `book` (docs/74 «In the room»). */
export const livekitBookPort = (room: DataRoom): ChannelPort<BookMessage> =>
  bookRoomOver(livekitTransport(room, BOOK_TOPIC));
