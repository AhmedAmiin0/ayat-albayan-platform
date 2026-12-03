import { canGrantShare, type JoinRole } from '@ab/schedule';
import { useEffect, useReducer, useState } from 'react';
import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import { REQUEST_TEXT } from './request-text';
import type { GrantShare } from './share-api';
import {
  decodeShare,
  EMPTY_SHARE,
  encodeShare,
  REQUEST_KINDS,
  SHARE_TOPIC,
  shareReducer,
  type ShareMessage,
  type ShareState,
} from './share-messages';
import { shareActions, shareLists, type ShareActions, type ShareLists } from './share-requests';
import { useGrantNotices } from './use-grant-notices';

export interface ShareRequests extends ShareLists, ShareActions {
  /** Staff: may answer requests, stop a guest's share or writing. */
  canGrant: boolean;
  /** A guest: may ask (only a guest's request counts). */
  canRequest: boolean;
  mine: ShareState['mine'];
  notice: string | null;
}

export interface ShareRequestOptions {
  room: RoomController;
  role: JoinRole;
  /** The API call behind a grant; null in a room with no such route. */
  grant: GrantShare | null;
  board: BoardController;
}

/** Guest requests and staff allow or deny, over data messages. */
export function useShareRequests({ room, role, grant, board }: ShareRequestOptions): ShareRequests {
  const [state, dispatch] = useReducer(shareReducer, EMPTY_SHARE);
  const [notice, setNotice] = useState<string | null>(null);
  const { snap, sendData, onData } = room;
  const me = snap.tiles.find((x) => x.isLocal)?.identity ?? '';
  const send = (msg: ShareMessage) => sendData(encodeShare(msg), { topic: SHARE_TOPIC });
  useEffect(
    () =>
      onData((packet) => {
        const msg = packet.topic === SHARE_TOPIC ? decodeShare(packet.bytes) : null;
        if (msg) dispatch({ kind: 'message', msg, from: packet.from, me });
      }),
    [onData, me],
  );
  useGrantNotices({
    flags: { screen: snap.shareAllowed, draw: board.canDraw, open: board.state.open },
    mine: state.mine,
    dispatch,
    setNotice,
  });
  const canGrant = canGrantShare(role, 'guest');
  const deniedKind = REQUEST_KINDS.find((k) => state.mine[k] === 'denied');
  return {
    canGrant,
    canRequest: role === 'guest',
    ...shareLists({
      pending: state.pending,
      tiles: snap.tiles,
      board: board.state,
      grant,
      canGrant,
    }),
    mine: state.mine,
    notice: notice ?? (deniedKind ? REQUEST_TEXT[deniedKind].denied : null),
    ...shareActions({ pending: state.pending, board, grant, dispatch, setNotice, send }),
  };
}
