import { useRoomBook } from '@ab/client-core/books';
import { isLeader } from '@ab/client-core/mushaf';
import { useState } from 'react';
import { call as apiCall } from '../../../lib/http/api';
import type { RoomTile } from '../../model/room-types';
import { nativeBookPort } from '../native';
import type { BookAccess, BookRoomOptions, RoomBooks, RoomBooksInput } from './room-books.types';

const isMe = (tile: RoomTile): boolean => tile.local;

const identityIn = ({ snap }: RoomBooksInput): string | null =>
  snap.tiles.find(isMe)?.identity ?? null;

/** A leader with the switch on, in a lesson held in our own classroom. */
const mayShare = ({ join, options }: RoomBooksInput): boolean =>
  options.enabled && isLeader(join.role) && !join.meet && join.lessonId !== null;

function accessOf({ join, options }: RoomBooksInput): BookAccess | null {
  const { lessonId, token } = join;
  const call = options.call ?? apiCall;
  return lessonId === null || token === null ? null : { call, lessonId, token };
}

const portsOf = (options: BookRoomOptions) => ({
  onSaveMarks: options.onSaveMarks ?? null,
  students: options.students ?? [],
});

/**
 * One book store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected (the web's use-room-books). Every viewer follows a shared book whatever the
 * switch; the switch only decides whether a leader may share one.
 */
export function useRoomBooks(input: RoomBooksInput): RoomBooks {
  const [port] = useState(() => nativeBookPort(input.room));
  const identity = identityIn(input);
  const connected = input.snap.status === 'connected';
  const core = useRoomBook({ identity, role: input.join.role, port, connected });
  const canShare = core.live && mayShare(input);
  return { ...core, canShare, access: accessOf(input), ...portsOf(input.options) };
}
