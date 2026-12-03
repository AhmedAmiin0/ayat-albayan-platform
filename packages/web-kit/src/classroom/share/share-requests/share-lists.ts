import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RequestKind } from '@ab/web-kit/classroom/share/share-messages';
import type { PendingView, ShareLists, ShareViewInput } from './share-requests.types';

type Board = BoardController['state'];

/** A request the room already answered no longer waits. */
const ANSWERED: Record<RequestKind, (tile: TileView, board: Board) => boolean> = {
  screen: (tile) => tile.shareAllowed,
  draw: (tile, board) => board.studentsCanDraw || board.allowed.includes(tile.identity),
  open: (_tile, board) => board.open,
};

const others = (tiles: TileView[]) => tiles.filter((x) => x.kind === 'camera' && !x.isLocal);
const isGuest = (tile: TileView) => tile.role === 'guest';
/** A screen request waits only where a grant route exists. */
const canAnswer = (what: RequestKind, input: ShareViewInput) =>
  what !== 'screen' || input.grant !== null;

function pendingViews(input: ShareViewInput, people: TileView[]): PendingView[] {
  return input.pending.flatMap(({ identity, what }) => {
    const tile = people.find((x) => x.identity === identity);
    const waits = (t: TileView) => !ANSWERED[what](t, input.board) && canAnswer(what, input);
    return tile && waits(tile) ? [{ tile, what }] : [];
  });
}

/** What staff see of the guests: requests to answer, granted shares and named drawers. */
export function shareLists(input: ShareViewInput): ShareLists {
  if (!input.canGrant) return { pending: [], granted: [], drawers: [] };
  const people = others(input.tiles);
  const { allowed } = input.board;
  return {
    pending: pendingViews(input, people),
    granted: input.grant ? people.filter((x) => isGuest(x) && x.shareAllowed) : [],
    drawers: people.filter((x) => isGuest(x) && allowed.includes(x.identity)),
  };
}
