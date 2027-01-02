import { repeater } from '../../mushaf/room/channel-repeats';
import { canManageBoard, type Drawer } from '../model';
import type { EarlyBoard } from './board-room.port';

/** Others usually know a newcomer within a second; the later ones are for a slow connection. */
const AGAIN_AFTER_MS: readonly number[] = [1000, 3000, 10_000];

interface EarlyPorts {
  me: Drawer;
  /** Sends the board as it is now to one person. */
  show: (identity: string) => void;
}

/**
 * LiveKit tells the others of a newcomer apart from the data channel, and they drop what comes
 * from someone they do not know yet. So a staff seat that changes the board right after joining
 * sends it again to those who were here first; otherwise it stays closed for them, and a second
 * staff seat would close it for everyone by greeting the newcomer with its own copy.
 */
export function earlyBoard({ me, show }: EarlyPorts): EarlyBoard {
  const here = new Set<string>();
  let changed = false;
  const repeats = repeater(() => {
    if (changed) here.forEach(show);
  }, AGAIN_AFTER_MS);
  if (canManageBoard(me.role)) repeats.arm();
  return {
    here: (identity) => void here.add(identity),
    left: (identity) => void here.delete(identity),
    said: (msg, to) => {
      changed ||= !to && msg.t !== 'sync-request';
    },
    stop: repeats.stop,
  };
}
