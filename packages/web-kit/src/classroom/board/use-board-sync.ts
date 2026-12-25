import type { JoinRole } from '@ab/schedule';
import { useCallback, useEffect, useEffectEvent, type RefObject } from 'react';
import type { DataPacketIn, RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import {
  boardAnswer,
  boardGreeter,
  decodeBoard,
  encodeBoard,
  heldBoard,
  tellBoard,
  type BoardInput,
  type BoardState,
  type Drawer,
} from '@ab/client-core/board';
import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { useBoardAsk } from './use-board-ask';

export interface BoardSyncOptions {
  room: Pick<RoomController, 'sendData' | 'onData' | 'participants' | 'onPresence'>;
  status: RoomStatus;
  me: { identity: string; role: JoinRole };
  state: RefObject<BoardState>;
  dispatch: (input: BoardInput) => void;
  /**
   * The engine carries little data (Agora, docs/82 §4): who can ask for the board is not sent it
   * unasked, one seat answers, and a page asks again until it is told.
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
    const board = () => (scarce ? tellBoard : heldBoard)(state.current, me);
    const greet = boardGreeter({
      me,
      holds: () => board().length > 0,
      give: (identity) => board().forEach((msg) => send(msg, [identity])),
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
 * a sync-request is answered to the asker only, and we ask for the board ourselves.
 */
export function useBoardSync(options: BoardSyncOptions): BoardSend {
  const { room, me, state, dispatch, scarce } = options;
  const { sendData, onData, participants } = room;
  const send = useCallback<BoardSend>(
    (msg, to) => sendData(encodeBoard(msg), { topic: BOARD_TOPIC, ...(to && { to }) }),
    [sendData],
  );
  const answer = useEffectEvent((asker: string, tries: number | undefined) => {
    const board = state.current;
    const msgs = scarce
      ? boardAnswer({ board, me, room: [me, ...participants()], asker, tries })
      : heldBoard(board, me);
    msgs.forEach((msg) => send(msg, [asker]));
  });

  useEffect(() => {
    const handle = (packet: DataPacketIn) => {
      if (packet.topic !== BOARD_TOPIC) return;
      const msg = decodeBoard(packet.bytes);
      if (!msg) return;
      if (msg.t !== 'sync-request') return dispatch({ msg, from: packet.from });
      answer(packet.from.identity, msg.tries);
    };
    return onData(handle);
  }, [onData, dispatch]);

  useBoardGreet({ ...options, send });
  useBoardAsk({ ...options, send });

  return send;
}
