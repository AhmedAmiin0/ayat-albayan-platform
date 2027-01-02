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
  type BoardGreeter,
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
  /** Sends the points the pen still holds. */
  flushRef: RefObject<() => void>;
}

export type BoardSend = (msg: BoardMessage, to?: string[]) => void;

type GreetRef = RefObject<BoardGreeter | null>;
type GreetOptions = Omit<BoardSyncOptions, 'dispatch'> & { send: BoardSend; greeterRef: GreetRef };

/** The board to send as a copy: points of a line still waiting to go out would arrive twice. */
function sentBoard({ state, flushRef }: Pick<BoardSyncOptions, 'state' | 'flushRef'>): BoardState {
  flushRef.current();
  return state.current;
}

/** A guardian's token cannot ask for the board: the holder sends it to each newcomer unasked. */
function useBoardGreet(options: GreetOptions): void {
  const { room, status, me, state, send, flushRef, greeterRef } = options;
  const { participants, onPresence } = room;
  useEffect(() => {
    if (status !== 'connected' || me.identity === '') return undefined;
    const greet = boardGreeter({ me, board: () => sentBoard({ state, flushRef }), send });
    greeterRef.current = greet;
    participants().forEach((who) => greet.hear({ t: 'here', who }));
    const off = onPresence((event) => greet.hear(event));
    return () => {
      off();
      greet.stop();
      greeterRef.current = null;
    };
  }, [participants, onPresence, status, me, state, send, flushRef, greeterRef]);
}

/**
 * The board on the data channel (topic `board`, reliable): incoming messages go to the reducer,
 * a sync-request is answered to the asker only, and on connecting we ask once ourselves. LiveKit
 * refuses what is sent before the first connection and can lose what is sent while it reconnects,
 * and a guardian cannot ask for it later, so that waits for the connection and goes out first.
 */
export function useBoardSync(options: BoardSyncOptions): BoardSend {
  const { room, status, me, state, dispatch, flushRef } = options;
  const { sendData, onData } = room;
  const live = useRef(false);
  const asked = useRef(false);
  const held = useRef<Parameters<BoardSend>[]>([]);
  const greeterRef: GreetRef = useRef(null);
  const send = useCallback<BoardSend>(
    (msg, to) => {
      if (!live.current) return void held.current.push([msg, to]);
      sendData(encodeBoard(msg), { topic: BOARD_TOPIC, ...(to && { to }) });
      greeterRef.current?.said(msg, to);
    },
    [sendData],
  );

  useEffect(() => {
    const apply = (input: BoardInput) => {
      const mine = greeterRef.current?.undoneBy(input.msg) ?? [];
      dispatch(input);
      mine.forEach((msg) => dispatch({ msg, from: me }));
    };
    const handle = (packet: DataPacketIn) => {
      if (packet.topic !== BOARD_TOPIC) return;
      const msg = decodeBoard(packet.bytes);
      if (!msg) return;
      if (msg.t !== 'sync-request') return apply({ msg, from: packet.from });
      const now = sentBoard({ state, flushRef });
      if (shouldAnswerSync(now, me.role)) {
        syncMessages(now).forEach((m) => send(m, [packet.from.identity]));
      }
    };
    return onData(handle);
  }, [onData, send, dispatch, state, flushRef, me]);

  useBoardGreet({ room, status, me, state, send, flushRef, greeterRef });

  useEffect(() => {
    if (status !== 'connected') return undefined;
    live.current = true;
    held.current.splice(0).forEach((said) => send(...said));
    if (!asked.current) send({ t: 'sync-request' });
    asked.current = true;
    return () => void (live.current = false);
  }, [status, send]);

  return send;
}
