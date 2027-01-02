import type { JoinRole } from '@ab/schedule';
import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { DataPacketIn, RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import {
  boardGreeter,
  decodeBoard,
  encodeBoard,
  shouldAnswerSync,
  syncMessages,
  type BoardInput,
  type BoardState,
} from '@ab/client-core/board';
import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';

export interface BoardSyncOptions {
  room: Pick<RoomController, 'sendData' | 'onData' | 'participants' | 'onPresence'>;
  status: RoomStatus;
  me: { identity: string; role: JoinRole };
  state: RefObject<BoardState>;
  dispatch: (input: BoardInput) => void;
}

export type BoardSend = (msg: BoardMessage, to?: string[]) => void;

type GreetOptions = Omit<BoardSyncOptions, 'dispatch'> & { send: BoardSend };

/** A guardian's token cannot ask for the board: the holder sends it to each newcomer unasked. */
function useBoardGreet({ room, status, me, state, send }: GreetOptions): void {
  const { participants, onPresence } = room;
  useEffect(() => {
    if (status !== 'connected' || me.identity === '') return undefined;
    const greet = boardGreeter({ me, board: () => state.current, send });
    participants().forEach((who) => greet.hear({ t: 'here', who }));
    const off = onPresence((event) => greet.hear(event));
    return () => {
      off();
      greet.stop();
    };
  }, [participants, onPresence, status, me, state, send]);
}

/**
 * The board on the data channel (topic `board`, reliable): incoming messages go to the reducer,
 * a sync-request is answered to the asker only, and on connecting we ask once ourselves. LiveKit
 * refuses what is sent before the first connection, and a guardian cannot ask for it later, so
 * that waits and goes out first.
 */
export function useBoardSync({ room, status, me, state, dispatch }: BoardSyncOptions): BoardSend {
  const { sendData, onData } = room;
  const asked = useRef(false);
  const early = useRef<Parameters<BoardSend>[]>([]);
  const send = useCallback<BoardSend>(
    (msg, to) => {
      if (asked.current) sendData(encodeBoard(msg), { topic: BOARD_TOPIC, ...(to && { to }) });
      else early.current.push([msg, to]);
    },
    [sendData],
  );
  const role = me.role;

  useEffect(() => {
    const handle = (packet: DataPacketIn) => {
      if (packet.topic !== BOARD_TOPIC) return;
      const msg = decodeBoard(packet.bytes);
      if (!msg) return;
      if (msg.t !== 'sync-request') return dispatch({ msg, from: packet.from });
      const now = state.current;
      if (shouldAnswerSync(now, role)) {
        syncMessages(now).forEach((m) => send(m, [packet.from.identity]));
      }
    };
    return onData(handle);
  }, [onData, send, dispatch, state, role]);

  useBoardGreet({ room, status, me, state, send });

  useEffect(() => {
    if (status !== 'connected' || asked.current) return;
    asked.current = true;
    early.current.splice(0).forEach((held) => send(...held));
    send({ t: 'sync-request' });
  }, [status, send]);

  return send;
}
