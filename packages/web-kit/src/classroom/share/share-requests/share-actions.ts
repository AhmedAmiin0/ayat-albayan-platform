import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { classroomErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import type { RequestKind } from '@ab/web-kit/classroom/share/share-messages';
import type { ShareActionContext, ShareActions } from './share-requests.types';

type Context = ShareActionContext;

const settle = (c: Context, identity: string, what: RequestKind) =>
  c.dispatch({ kind: 'settled', identity, what });

function share(c: Context, tile: TileView, on: boolean): void {
  settle(c, tile.identity, 'screen');
  c.grant?.({ identity: tile.identity, allow: on }).catch((e: unknown) =>
    c.setNotice(classroomErrorText(e)),
  );
}

function allowDraw(c: Context, tile: TileView): void {
  settle(c, tile.identity, 'draw');
  c.board.allowDrawer(tile.identity, true);
}

/** Opening the board answers every open-board request at once. */
function openBoard(c: Context): void {
  c.pending.filter((p) => p.what === 'open').forEach((p) => settle(c, p.identity, 'open'));
  c.board.openForAll();
}

const ALLOW: Record<RequestKind, (c: Context, tile: TileView) => void> = {
  screen: (c, tile) => share(c, tile, true),
  draw: allowDraw,
  open: openBoard,
};

/** The guest's ask and the staff's answers, as data messages, board calls and grants. */
export function shareActions(c: Context): ShareActions {
  return {
    request: (what) => {
      c.setNotice(null);
      c.dispatch({ kind: 'asked', what });
      c.send({ t: 'request', what });
    },
    allow: ({ tile, what }) => ALLOW[what](c, tile),
    deny: ({ tile, what }) => {
      settle(c, tile.identity, what);
      c.send({ t: 'deny', who: tile.identity, what });
    },
    revoke: (tile) => share(c, tile, false),
    revokeDraw: (tile) => c.board.allowDrawer(tile.identity, false),
    dismiss: () => {
      c.setNotice(null);
      c.dispatch({ kind: 'dismissed' });
    },
  };
}
