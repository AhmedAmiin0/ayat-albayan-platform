import type { RoomPresence } from '@ab/schedule';
import { useState } from 'react';
import { usePhoneBoard, type BoardRoomOptions, type PhoneBoardInput } from '../board';
import { useBookPerm, useRoomBooks, type BookRoomOptions, type RoomBooksInput } from '../books';
import type { RoomHost } from '../host/host-types';
import { useHostPanel } from '../host/use-host-panel';
import type { SheetName } from '../live/LiveSheet';
import { useRoomMushaf, type MushafRoomOptions, type RoomMushafInput } from '../mushaf';
import { useRoomSession, type RoomSessionInput } from '../state/use-room-session';
import { usePhoneRoomVideo, type RoomVideoInput, type VideoRoomOptions } from '../video';
import { useLeaveGuard, type BackSource } from './use-leave-guard';

export interface RoomChat {
  unread: number;
  open: () => void;
  /** A trial lesson (the join answer's chat off): hidden (staff), or explained (the family). */
  whenLocked: 'hide' | 'explain';
}

export interface RoomScreenInput extends RoomSessionInput {
  onExit: () => void;
  host?: RoomHost | null | undefined;
  chat?: RoomChat | null | undefined;
  /** Who the lesson says is inside (its `room.inRoom`), where the app knows it. */
  presence?: readonly RoomPresence[] | undefined;
  /** The app leaves the room before opening its web room. */
  onBrowser?: (() => void) | undefined;
  /** The navigator's `beforeRemove`: Android's back asks first while in the room. */
  backSource?: BackSource | undefined;
  /** The shared mushaf page: the admin switch and, for the lesson teacher, the save. */
  mushaf?: MushafRoomOptions | undefined;
  /** The whiteboard drawn on the phone: the admin switch. */
  board?: BoardRoomOptions | undefined;
  /** The lesson's books (docs/74): the admin switch and, for the lesson teacher, the save. */
  books?: BookRoomOptions | undefined;
  /** The watch-together video: the admin switch. */
  video?: VideoRoomOptions | undefined;
}

const NO_SHARE: MushafRoomOptions = { enabled: false };
const NO_VIDEO: VideoRoomOptions = { enabled: false };

type Joined = ReturnType<typeof useRoomSession>['joined'];
const roleOf = (joined: Joined) => joined?.role ?? null;
/** The join answer turned the chat off: a trial lesson. */
const lockedChat = (joined: Joined): boolean => joined?.chat === false;

const isMeet = (joined: Joined): boolean => joined?.meet === true;

/** The shared page rides on this session's room; one saved page per lesson or meeting. */
const mushafInput = (
  session: ReturnType<typeof useRoomSession>,
  options: MushafRoomOptions | undefined,
): RoomMushafInput => ({
  room: session.client,
  snap: session.snap,
  join: {
    role: roleOf(session.joined),
    meet: isMeet(session.joined),
    key: `${session.target.kind}-${session.target.id}`,
  },
  options: options ?? NO_SHARE,
});

const boardInput = (
  session: ReturnType<typeof useRoomSession>,
  options: BoardRoomOptions | undefined,
): PhoneBoardInput => ({
  room: session.client,
  snap: session.snap,
  role: roleOf(session.joined),
  options: options ?? { enabled: false },
});

/** The shared book rides on the same room; its pages are read with the lesson and room token. */
const booksInput = (
  session: ReturnType<typeof useRoomSession>,
  options: BookRoomOptions | undefined,
): RoomBooksInput => ({
  room: session.client,
  snap: session.snap,
  join: {
    role: roleOf(session.joined),
    meet: isMeet(session.joined),
    lessonId: session.target.kind === 'lesson' ? session.target.id : null,
    token: session.joined?.token ?? null,
  },
  options: options ?? { enabled: false },
});

/** The video rides on the same room and join as the shared page. */
const videoInput = (
  session: ReturnType<typeof useRoomSession>,
  options: VideoRoomOptions | undefined,
): RoomVideoInput => ({ ...mushafInput(session, undefined), options: options ?? NO_VIDEO });

/** Null when this room shows no chat control. */
function chatControl(chat: RoomChat | null, locked: boolean, explain: () => void) {
  if (!chat || (locked && chat.whenLocked === 'hide')) return null;
  return { unread: locked ? 0 : chat.unread, open: locked ? explain : chat.open };
}

/** Leaving stays on the screen; only back exits. */
export function useRoomFlow(props: RoomScreenInput) {
  const { onExit, host, chat, presence, backSource, onBrowser, ...rest } = props;
  const { mushaf, books, video, board, ...input } = rest;
  const session = useRoomSession(input);
  const page = useRoomMushaf(mushafInput(session, mushaf));
  const shelf = useRoomBooks(booksInput(session, books));
  const bookPerm = useBookPerm(shelf, session.snap.tiles);
  const shared = usePhoneRoomVideo(videoInput(session, video));
  const phoneBoard = usePhoneBoard(boardInput(session, board));
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const live = session.phase.step === 'live';
  const panel = useHostPanel({
    host: host ?? null,
    me: roleOf(session.joined),
    tiles: session.snap.tiles,
    onEnded: session.endedForAll,
  });
  useLeaveGuard(backSource, live, () => setSheet('leave'));
  const leave = () => {
    setSheet(null);
    session.leave();
  };
  return {
    session,
    live,
    panel,
    mushaf: page,
    books: shelf,
    bookPerm,
    video: shared,
    board: phoneBoard,
    presence: presence ?? [],
    sheet: live ? sheet : null,
    openSheet: setSheet,
    closeSheet: () => setSheet(null),
    leave,
    back: onExit,
    browser: onBrowser
      ? () => {
          leave();
          onExit();
          onBrowser();
        }
      : null,
    chat: chatControl(chat ?? null, lockedChat(session.joined), () => setSheet('chatLocked')),
  };
}
