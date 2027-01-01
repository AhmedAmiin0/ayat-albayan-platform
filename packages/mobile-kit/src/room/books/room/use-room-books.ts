import { BOOK_MAX_MB_CEILING } from '@ab/shared';
import { chunkedSha256 } from '@ab/client-core';
import { useCloseBookWhenOff, useRoomBook } from '@ab/client-core/books';
import { isLeader } from '@ab/client-core/mushaf';
import { useState } from 'react';
import { call as apiCall } from '../../../lib/http/api';
import { inRoom } from '../../model/room-presence';
import type { RoomTile } from '../../model/room-types';
import { nativeBookPort, nativeBookUpload, pickBookPdf } from '../native';
import type {
  BookAccess,
  BookRoomOptions,
  BookUploadPorts,
  RoomBooks,
  RoomBooksInput,
} from './room-books.types';

/**
 * The most a phone sends whatever books_max_mb says: the installed builds read the whole file into
 * JavaScript memory (no file-system module) and hash it there, which 15 MB is known to fit.
 */
const PHONE_BOOK_MAX_MB = 15;

/** Hermes has no Web Crypto: the version is hashed in plain JavaScript, a chunk per turn. */
const phoneSha256 = chunkedSha256();

const isMe = (tile: RoomTile): boolean => tile.local;

const identityIn = ({ snap }: RoomBooksInput): string | null =>
  snap.tiles.find(isMe)?.identity ?? null;

/** A leader with the switch on, in a lesson or a meeting held in our own classroom. */
const mayShare = ({ join, options }: RoomBooksInput): boolean =>
  options.enabled && isLeader(join.role) && !join.meet;

function accessOf({ join, options }: RoomBooksInput): BookAccess | null {
  const { target, token } = join;
  const call = options.call ?? apiCall;
  return token === null ? null : { call, target, token };
}

const portsOf = (options: BookRoomOptions) => ({
  onSaveMarks: options.onSaveMarks ?? null,
  students: options.students ?? [],
});

const portsFor = (options: BookRoomOptions, access: BookAccess) => ({
  call: access.call,
  maxMb: Math.min(options.maxMb ?? BOOK_MAX_MB_CEILING, PHONE_BOOK_MAX_MB),
  pick: options.pick ?? pickBookPdf,
  upload: options.upload ?? nativeBookUpload,
  sha256: options.sha256 ?? phoneSha256,
});

/** A leader who may share books, holds books.upload_own and whose room reads its books. */
function uploadsOf(input: RoomBooksInput, canShare: boolean): BookUploadPorts | null {
  const access = accessOf(input);
  const may = canShare && input.options.canUpload === true;
  return may && access ? portsFor(input.options, access) : null;
}

/**
 * One book store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected (the web's use-room-books). Every viewer follows a shared book whatever the
 * switch; the switch decides whether a leader may share one, and turned off it makes the leader
 * close the shared book for everyone.
 */
export function useRoomBooks(input: RoomBooksInput): RoomBooks {
  const [port] = useState(() => nativeBookPort(input.room));
  const identity = identityIn(input);
  const connected = input.snap.status === 'connected';
  const present = inRoom(input.snap.status);
  const core = useRoomBook({ identity, role: input.join.role, port, connected, present });
  useCloseBookWhenOff(core, input.options);
  const canShare = core.live && mayShare(input);
  const uploads = uploadsOf(input, canShare);
  return { ...core, canShare, access: accessOf(input), ...portsOf(input.options), uploads };
}
