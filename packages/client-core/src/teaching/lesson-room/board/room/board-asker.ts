import { repeater } from '../../mushaf/room/channel-repeats';
import { canManageBoard } from '../model';
import type { AskerPorts, BoardAsker } from './board-room.port';

/**
 * Asks for the board until it is told. On Agora nothing keeps a message for a seat that is away,
 * and one that is gone still counts as present for about 20 s, so a single request can go unheard.
 * After the last repeat only a staff seat that comes or goes is a reason to ask again.
 */
export function boardAsker({ ask, hasStaff }: AskerPorts): BoardAsker {
  let tries = 0;
  let isTold = false;
  const again = () => {
    ask(tries);
    tries += 1;
  };
  const repeats = repeater(again);
  const start = () => {
    tries = 0;
    again();
    repeats.arm();
  };
  return {
    start,
    hear: ({ t, who }) => {
      if (!isTold && t !== 'here' && canManageBoard(who.role)) start();
    },
    answered: (from) => {
      if (!canManageBoard(from.role) && hasStaff()) return;
      isTold = true;
      repeats.stop();
    },
    stop: repeats.stop,
  };
}
