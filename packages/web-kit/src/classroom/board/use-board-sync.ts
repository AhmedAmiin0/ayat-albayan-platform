import type { JoinRole } from '@ab/schedule';
import { useCallback, useEffect, useEffectEvent, type RefObject } from 'react';
import type { DataPacketIn, RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import {
  boardAnswer,
  boardGreeter,
  decodeBoard,
  encodeBoard,
  shouldAnswerSync,
  syncMessages,
  type BoardInput,
  type BoardState,
  type Drawer,
} from '@ab/client-core/board';
import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';

export interface BoardSyncOptions {
  room: Pick<RoomController, 'sendData' | 'onData' | 'participants' | 'onPresence'>;
  status: RoomStatus;
  me: { identity: string; role: JoinRole };
  state: RefObject<BoardState>;
  dispatch: (input: BoardInput) => void;
  /**
   * The engine carries little data, and loses none on the way to a newcomer (docs/81 §4): who can
   * ask for the board is not sent it unasked as well.
   */
  scarce?: boolean;
}

export type BoardSend = (msg: BoardMessage, to?: string[]) => void;

type GreetOptions = Omit<BoardSyncOptions, 'dispatch'> & { send: BoardSend };

const cannotAsk = (who: Drawer): boolean => who.role === 'guardian';

/** A guardian's token cannot ask for the board: the holder sends it to each newcomer unasked. */
function useBoardGreet({ room, status, me, state, send, scarce }: GreetOptions): void {
  const { participants, onPresence } = room;
  useEffect(() => {
    if (status !== 'connected' || me.identity === '') return undefined;
    const greet = boardGreeter({
      me,
      holds: () => shouldAnswerSync(state.current, me.role),
      give: (identity) => syncMessages(state.current).forEach((msg) => send(msg, [identity])),
      ...(scarce && { greets: cannotAsk }),
    });
    participants().forEach((who) => greet.hear({ t: 'here', who }));
    const off = onPresence((event) => greet.hear(event));
    return () => {
      off();
      greet.stop();
    };
  }, [participants, onPresence, status, me, state, send, scarce]);
}

/**
 * The board on the data channel (topic `board`, reliable): incoming messages go to the reducer,
 * a sync-request is answered to the asker only, and we ask ourselves on each connecting: after a
 * drop too, since nothing that was drawn or cleared meanwhile comes again.
 */
export function useBoardSync(options: BoardSyncOptions): BoardSend {
  const { room, status, me, state, dispatch } = options;
  const { sendData, onData, participants } = room;
  const send = useCallback<BoardSend>(
    (msg, to) => sendData(encodeBoard(msg), { topic: BOARD_TOPIC, ...(to && { to }) }),
    [sendData],
  );
  const answer = useEffectEvent((asker: string) =>
    boardAnswer({ board: state.current, me, room: [me, ...participants()], asker }).forEach((msg) =>
      send(msg, [asker]),
    ),
  );
  const ask = useEffectEvent(() => {
    const msg: BoardMessage = { t: 'sync-request' };
    dispatch({ msg, from: me });
    send(msg);
  });

  useEffect(() => {
    const handle = (packet: DataPacketIn) => {
      if (packet.topic !== BOARD_TOPIC) return;
      const msg = decodeBoard(packet.bytes);
      if (!msg) return;
      if (msg.t !== 'sync-request') return dispatch({ msg, from: packet.from });
      answer(packet.from.identity);
    };
    return onData(handle);
  }, [onData, dispatch]);

  useBoardGreet({ ...options, send });

  useEffect(() => {
    if (status === 'connected') ask();
  }, [status]);

  return send;
}
