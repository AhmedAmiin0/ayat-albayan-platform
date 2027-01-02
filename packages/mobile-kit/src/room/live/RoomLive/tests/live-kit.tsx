import { createBookStore } from '@ab/client-core/books';
import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { createMushafStore } from '@ab/client-core/mushaf';
import { createVideoStore } from '@ab/client-core/video';
import { screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AppText } from '../../../../ui';
import type { CamOff, MicOff } from '../../../model/mic';
import { EMPTY_SNAPSHOT, type RoomSnapshot } from '../../../model/room-types';
import { fakeFiles, fakeFont } from '../../../mushaf/testing/mushaf-pages.fixture';
import { LEAD } from '../../../mushaf/testing/mushaf-stage.fixture';
import type { PhoneBoard } from '../../../board';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import type { RoomBooks } from '../../../books';
import type { RoomScreenShare } from '../../../screen-share';
import { freshQueryClient, renderWithQuery } from '../../../../testing';
import { fakePlatform, tile } from '../../../state/room-test-kit';
import type { RoomVideo } from '../../../video';
import { RoomLive } from '../RoomLive';

// Test-only: the live room with every share off unless a test turns one on.

const { Video } = fakePlatform();
const noop = jest.fn();

const controls = ({ mutedByStaff = false, camByStaff = false, micOff, camOff }: Drawn) => ({
  toggleMic: noop,
  toggleCam: noop,
  nextOutput: noop,
  openChat: noop,
  leave: noop,
  output: null,
  front: true,
  switchCamera: noop,
  switching: false,
  mutedByStaff,
  micOff: micOff ?? null,
  turnMicOn: noop,
  openMicSettings: noop,
  closeMicNotice: noop,
  camByStaff,
  closeStaffNotice: noop,
  camOff: camOff ?? null,
  turnCamOn: noop,
  openCamSettings: noop,
  closeCamNotice: noop,
});

export const QUIET: RoomScreenShare = {
  own: {
    offer: null,
    family: false,
    failed: false,
    notice: null,
    start: noop,
    stop: noop,
    request: noop,
    dismiss: noop,
  },
  grants: { asks: [], sharers: [], error: null, allow: noop, notNow: noop, revoke: noop },
};

const ACCESS = { call: noop, target: { kind: 'lesson', id: 'l-1' } as const, token: 'tok' };

/** A teacher's link video, switch on. */
export const aVideo = (): RoomVideo => ({
  video: createVideoStore({ identity: 't', role: 'teacher' }, () => 0),
  open: false,
  enabled: true,
});

interface Drawn {
  mutedByStaff?: boolean;
  camByStaff?: boolean;
  micOff?: MicOff;
  camOff?: CamOff;
  board?: PhoneBoard;
  share?: RoomScreenShare;
  video?: RoomVideo;
  /** The app's ring buttons. */
  ring?: ReactNode;
  /** A book shared and readable: the page holds the stage. */
  bookOpen?: boolean;
  /** The person leads the books (the books button). */
  booksLeader?: boolean;
  /** The person may share the mushaf (its own button, while the books are switched off). */
  mushafLeader?: boolean;
}

/** The leader's book as `bookOpen` says: on the stage, or none yet. */
function shelfOf(open: boolean) {
  const store = createBookStore(LEAD);
  if (open) store.open({ id: BOOK_ID, version: VERSION });
  return store;
}

const booksOf = (drawn: Drawn): RoomBooks => ({
  store: shelfOf(drawn.bookOpen ?? false),
  open: drawn.bookOpen ?? false,
  canShare: drawn.booksLeader ?? false,
  access: drawn.bookOpen || drawn.booksLeader ? ACCESS : null,
  onSaveMarks: null,
  students: [],
  sheet: { shown: false, show: noop, hide: noop },
  refused: { shown: false, show: noop, hide: noop },
  uploads: null,
});

function roomOf(snap: Partial<RoomSnapshot>, drawn: Drawn) {
  const { board = aPhoneBoard(), share = QUIET } = drawn;
  const shown: RoomSnapshot = { ...EMPTY_SNAPSHOT, status: 'connected', tiles: [tile()], ...snap };
  return (
    <RoomLive
      snap={shown}
      Video={Video}
      controls={controls(drawn)}
      chatUnread={null}
      mushaf={{
        mushaf: createMushafStore(LEAD),
        open: false,
        canShare: drawn.mushafLeader ?? false,
        meeting: false,
        onSaveMarks: null,
        students: [],
        files: fakeFiles(),
        font: fakeFont(),
      }}
      books={booksOf(drawn)}
      sheet={<AppText>sheet</AppText>}
      board={board}
      video={drawn.video}
      screen={share}
      ring={drawn.ring}
    />
  );
}

export const drawRoom = (snap: Partial<RoomSnapshot>, drawn: Drawn = {}) =>
  renderWithQuery(roomOf(snap, drawn), freshQueryClient());

/** The same room later: what it kept stays. */
export const redrawRoom = (drawn: Drawn) => screen.rerender(roomOf({}, drawn));
