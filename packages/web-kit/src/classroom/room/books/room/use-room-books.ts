import { createBookStore, useBookStatus, useBookSync, type BookStore } from '@ab/client-core/books';
import { isLeader } from '@ab/client-core/mushaf';
import { lessonOfRoom } from '@ab/schedule';
import { BOOK_MAX_MB_CEILING } from '@ab/shared';
import { useState } from 'react';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import { livekitBookPort } from '@ab/web-kit/classroom/room/books/livekit-book.adapter';
import { webBookUpload } from '@ab/web-kit/classroom/room/books/web-book-upload.adapter';
import { webMushafStorage } from '@ab/web-kit/classroom/room/mushaf/mushaf-storage.web.adapter';
import { call as apiCall } from '@ab/web-kit/lib/http/api/api';
import type { BookAccess, BookRoomOptions, RoomBooks, RoomBooksInput } from './room-books.types';
import { useCloseBookWhenOff } from './use-close-book-when-off';

interface Held {
  identity: string | null;
  store: BookStore;
}

const isMe = (tile: TileView): boolean => tile.isLocal;

const identityIn = (room: RoomController): string | null =>
  room.snap.tiles.find(isMe)?.identity ?? null;

/** A leader's book is kept per room in this browser, so a reload keeps its page and rings. */
function hold(identity: string | null, input: RoomBooksInput): Held {
  const me = { identity: identity ?? '', role: input.join.role };
  const saved = { key: input.join.room, storage: input.options.storage ?? webMushafStorage };
  return { identity, store: createBookStore(me, undefined, saved) };
}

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
 * while connected. Every viewer follows a shared book whatever its own switch (a link student's
 * page passes none); the switch decides whether a leader may share one, and turned off it makes
 * the leader close the shared book for everyone.
 */
export function useRoomBooks(input: RoomBooksInput): RoomBooks {
  const { room } = input;
  const identity = identityIn(room);
  const [port] = useState(() => livekitBookPort(room));
  const [held, setHeld] = useState<Held>(() => hold(identity, input));
  const [shown, setShown] = useState(false);
  if (held.identity !== identity) setHeld(hold(identity, input));
  const live = held.identity !== null && room.snap.status === 'connected';
  useBookSync(held.store, live ? port : null);
  const { book } = useBookStatus(held.store);
  const sharing = live && isLeader(input.join.role) && book !== null;
  useCloseBookWhenOff({ store: held.store, sharing, enabled: input.options.enabled });
  return {
    store: held.store,
    open: live && book !== null,
    canShare: live && mayShare(input),
    access: accessOf(input),
    ...portsOf(input.options),
    sheet: { shown, show: () => setShown(true), hide: () => setShown(false) },
  };
}
