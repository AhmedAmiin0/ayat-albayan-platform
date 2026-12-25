import { useEffect, useEffectEvent, useRef } from 'react';
import { boardAsker, canManageBoard, decodeBoard, type Drawer } from '@ab/client-core/board';
import { BOARD_TOPIC } from '@ab/shared/board';
import type { DataPacketIn } from '@ab/web-kit/classroom/room/components/room-types';
import type { BoardSend, BoardSyncOptions } from './use-board-sync';

type AskOptions = Omit<BoardSyncOptions, 'state'> & { send: BoardSend };

const hearsBoard =
  (told: (from: Drawer) => void) =>
  ({ topic, bytes, from }: DataPacketIn): void => {
    if (topic === BOARD_TOPIC && decodeBoard(bytes)?.t === 'sync') told(from);
  };

/** LiveKit: once for a page, since its holder also sends every newcomer the board unasked. */
function useAskOnce({ status, send, scarce }: AskOptions): void {
  const asked = useRef(false);
  useEffect(() => {
    if (scarce || status !== 'connected' || asked.current) return;
    asked.current = true;
    send({ t: 'sync-request' });
  }, [scarce, status, send]);
}

/**
 * Asks the room for the board. On Agora on each connecting and until it is told, since nothing
 * that was drawn or cleared during a drop comes again.
 */
export function useBoardAsk(options: AskOptions): void {
  const { room, status, me, dispatch, send, scarce } = options;
  const { participants, onData, onPresence } = room;
  useAskOnce(options);
  const doubtMine = useEffectEvent(() => dispatch({ msg: { t: 'sync-request' }, from: me }));

  useEffect(() => {
    if (!scarce || status !== 'connected') return undefined;
    const asker = boardAsker({
      ask: (tries) => send({ t: 'sync-request', tries }),
      hasStaff: () => participants().some((who) => canManageBoard(who.role)),
    });
    const offs = [onPresence(asker.hear), onData(hearsBoard(asker.answered)), asker.stop];
    doubtMine();
    asker.start();
    return () => offs.forEach((off) => off());
  }, [scarce, status, participants, onData, onPresence, send]);
}
