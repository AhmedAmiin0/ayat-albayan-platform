import { useRoomBook } from '@ab/client-core/books';
import { isLeader } from '@ab/client-core/mushaf';
import { lessonOfRoom } from '@ab/schedule';
import { BOOK_MAX_MB_CEILING } from '@ab/shared';
import { useState } from 'react';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import { livekitBookPort } from '@ab/web-kit/classroom/room/books/livekit-book.adapter';
import { webBookUpload } from '@ab/web-kit/classroom/room/books/web-book-upload.adapter';
import { call as apiCall } from '@ab/web-kit/lib/http/api/api';
import type { BookAccess, BookRoomOptions, RoomBooks, RoomBooksInput } from './room-books.types';

const isMe = (tile: TileView): boolean => tile.isLocal;

const identityIn = (room: RoomController): string | null =>
  room.snap.tiles.find(isMe)?.identity ?? null;

/** A leader with the switch on, in a lesson held in our own classroom. */
const mayShare = ({ join, options }: RoomBooksInput): boolean =>
  options.enabled && isLeader(join.role) && join.meet !== true && Boolean(options.lessonId);

const portsOf = (options: BookRoomOptions) => ({
  canUpload: options.canUpload ?? false,
  maxMb: options.maxMb ?? BOOK_MAX_MB_CEILING,
  upload: options.upload ?? webBookUpload,
  onSaveMarks: options.onSaveMarks ?? null,
  students: options.students ?? [],
});

/** The lesson card's id, else the lesson of the room (a student or guardian from a link). */
function accessOf({ join, options }: RoomBooksInput): BookAccess | null {
  const lessonId = options.lessonId ?? lessonOfRoom(join.room);
  const call = options.call ?? apiCall;
  return lessonId === null ? null : { call, lessonId, token: join.token };
}

/**
 * One book store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected. Every viewer follows a shared book whatever the switch; the switch only
 * decides whether a leader may share one.
 */
export function useRoomBooks(input: RoomBooksInput): RoomBooks {
  const { room } = input;
  const [port] = useState(() => livekitBookPort(room));
  const identity = identityIn(room);
  const connected = room.snap.status === 'connected';
  const core = useRoomBook({ identity, role: input.join.role, port, connected });
  return {
    store: core.store,
    open: core.open,
    canShare: core.live && mayShare(input),
    access: accessOf(input),
    ...portsOf(input.options),
    sheet: core.sheet,
  };
}
