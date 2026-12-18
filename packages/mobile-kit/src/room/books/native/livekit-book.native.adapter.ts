import { bookRoomOver } from '@ab/client-core/books';
import type { ChannelPort } from '@ab/client-core/mushaf';
import { BOOK_TOPIC, type BookMessage } from '@ab/shared';
import type { RoomData } from '../../model/room-data.types';
import { nativeTransport } from '../../mushaf/native';

/** The shared book page on the phone room's data channel, topic `book` (docs/74). */
export const nativeBookPort = (room: RoomData): ChannelPort<BookMessage> =>
  bookRoomOver(nativeTransport(room, BOOK_TOPIC));
