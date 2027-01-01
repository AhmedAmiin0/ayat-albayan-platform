import { useLastSharedWins } from '@ab/client-core/books';
import { useState } from 'react';
import { usePhoneBoard, type BoardRoomOptions, type PhoneBoardInput } from '../board';
import { useBookPerm, useRoomBooks, type BookRoomOptions, type RoomBooksInput } from '../books';
import { useHostPanel } from '../host/use-host-panel';
import type { SheetName } from '../live/LiveSheet';
import { useRoomMushaf, type MushafRoomOptions, type RoomMushafInput } from '../mushaf';
import { usePhoneScreenShare } from '../screen-share';
import { useRoomSession } from '../state/use-room-session';
import { usePhoneRoomVideo, type RoomVideoInput, type VideoRoomOptions } from '../video';
import { screenInput } from './screen-input';
import type { RoomChat, RoomScreenInput } from './room-flow.types';
import { useLeaveGuard } from './use-leave-guard';

const NO_SHARE: MushafRoomOptions = { enabled: false };
const NO_VIDEO: VideoRoomOptions = { enabled: false };

type Joined = ReturnType<typeof useRoomSession>['joined'];
const roleOf = (joined: Joined) => joined?.role ?? null;
/** The join answer turned the chat off: a trial lesson. */
const lockedChat = (joined: Joined): boolean => joined?.chat === false;

const isMeet = (joined: Joined): boolean => joined?.meet === true;
const endOpensOf = (joined: Joined): string | undefined => joined?.endOpensAt;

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
    meeting: session.target.kind === 'meeting',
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

/** The shared book rides on the same room; its pages are read by its target and token. */
const booksInput = (
  session: ReturnType<typeof useRoomSession>,
  options: BookRoomOptions | undefined,
): RoomBooksInput => ({
  room: session.client,
  snap: session.snap,
  join: {
    role: roleOf(session.joined),
    meet: isMeet(session.joined),
    target: session.target,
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

interface BrowserExit {
  exit: () => void;
  leave: () => void;
  onExit: () => void;
  onBrowser: (() => void) | undefined;
}

/** Open in the browser: the guard lets this back pass, the room is left, then the web opens. */
function browserOf({ exit, leave, onExit, onBrowser }: BrowserExit): (() => void) | null {
  if (!onBrowser) return null;
  return () => {
    exit();
    leave();
    onExit();
    onBrowser();
  };
}

/** Leaving stays on the screen; only back exits. */
export function useRoomFlow(props: RoomScreenInput) {
  const { onExit, host, chat, presence, backSource, onBrowser, ...rest } = props;
  const { mushaf, books, video, board, share, ...input } = rest;
  const session = useRoomSession(input);
  const page = useRoomMushaf(mushafInput(session, mushaf));
  const shelf = useRoomBooks(booksInput(session, books));
  useLastSharedWins(shelf.store, page.mushaf);
  const bookPerm = useBookPerm(shelf, session.snap.tiles);
  const shared = usePhoneRoomVideo(videoInput(session, video));
  const phoneBoard = usePhoneBoard(boardInput(session, board));
  const screen = usePhoneScreenShare(screenInput(session, share, host));
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const live = session.phase.step === 'live';
  const panel = useHostPanel({
    host: host ?? null,
    me: roleOf(session.joined),
    tiles: session.snap.tiles,
    onEnded: session.endedForAll,
    endOpensAt: endOpensOf(session.joined),
  });
  const exit = useLeaveGuard(backSource, live, () => setSheet('leave'));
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
    screen,
    presence: presence ?? [],
    sheet: live ? sheet : null,
    openSheet: setSheet,
    closeSheet: () => setSheet(null),
    leave,
    back: onExit,
    browser: browserOf({ exit, leave, onExit, onBrowser }),
    chat: chatControl(chat ?? null, lockedChat(session.joined), () => setSheet('chatLocked')),
  };
}
