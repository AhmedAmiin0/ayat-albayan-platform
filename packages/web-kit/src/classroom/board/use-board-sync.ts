import type { JoinRole } from '@ab/schedule';
import { useEffect, useRef, type RefObject } from 'react';
import type { DataPacketIn, RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import {
  BOARD_TOPIC,
  decodeMessage,
  encodeMessage,
  syncMessages,
  type BoardMessage,
} from './model/messages';
import type { BoardState } from './model/model';
import { shouldAnswerSync, type BoardInput } from './model/reducer';

export interface BoardSyncOptions {
  room: Pick<RoomController, 'sendData' | 'onData'>;
  status: RoomStatus;
  me: { identity: string; role: JoinRole };
  state: RefObject<BoardState>;
  dispatch: (input: BoardInput) => void;
}

export type BoardSend = (msg: BoardMessage, to?: string[]) => void;

/** Sends one board message on the board topic, to `to` only when given. */
const boardSender =
  (sendData: BoardSyncOptions['room']['sendData']): BoardSend =>
  (msg, to) =>
    sendData(encodeMessage(msg), { topic: BOARD_TOPIC, ...(to && { to }) });

/**
 * The board on the data channel (topic `board`, reliable): incoming messages go to the reducer,
 * a sync-request is answered to the asker only, and on connecting we ask once ourselves.
 */
export function useBoardSync({ room, status, me, state, dispatch }: BoardSyncOptions): BoardSend {
  const { sendData, onData } = room;
  const role = me.role;

  useEffect(() => {
    const send = boardSender(sendData);
    const handle = (packet: DataPacketIn) => {
      if (packet.topic !== BOARD_TOPIC) return;
      const msg = decodeMessage(packet.bytes);
      if (!msg) return;
      if (msg.t !== 'sync-request') {
        dispatch({ msg, from: packet.from });
        return;
      }
      const now = state.current;
      if (shouldAnswerSync(now, role)) {
        syncMessages(now).forEach((m) => send(m, [packet.from.identity]));
      }
    };
    return onData(handle);
  }, [onData, sendData, dispatch, state, role]);

  const asked = useRef(false);
  useEffect(() => {
    if (status !== 'connected' || asked.current) return;
    asked.current = true;
    boardSender(sendData)({ t: 'sync-request' });
  }, [status, sendData]);

  return boardSender(sendData);
}
