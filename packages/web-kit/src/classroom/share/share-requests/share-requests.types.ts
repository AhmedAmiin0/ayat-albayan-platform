import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { GrantShare } from '@ab/web-kit/classroom/share/share-api';
import type {
  RequestKind,
  ShareInput,
  ShareMessage,
  ShareState,
} from '@ab/web-kit/classroom/share/share-messages';

export interface PendingView {
  tile: TileView;
  what: RequestKind;
}

export interface ShareViewInput {
  pending: ShareState['pending'];
  tiles: TileView[];
  board: BoardController['state'];
  /** The API call behind a grant; null in a room with no such route. */
  grant: GrantShare | null;
  canGrant: boolean;
}

export interface ShareLists {
  /** Staff: guests waiting for an answer, with what they ask for. */
  pending: PendingView[];
  /** Staff: guests allowed to share now. */
  granted: TileView[];
  /** Staff: guests allowed by name to draw on the board. */
  drawers: TileView[];
}

export interface ShareActionContext {
  pending: ShareState['pending'];
  board: Pick<BoardController, 'allowDrawer' | 'openForAll'>;
  grant: GrantShare | null;
  dispatch: (input: ShareInput) => void;
  setNotice: (notice: string | null) => void;
  send: (msg: ShareMessage) => void;
}

export interface ShareActions {
  request: (what: RequestKind) => void;
  allow: (p: PendingView) => void;
  deny: (p: PendingView) => void;
  revoke: (tile: TileView) => void;
  revokeDraw: (tile: TileView) => void;
  dismiss: () => void;
}
