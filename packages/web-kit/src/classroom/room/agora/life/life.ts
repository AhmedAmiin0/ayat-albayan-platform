import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { askVerdict, endOf, verdictOf } from '@ab/web-kit/classroom/room/agora/seat';
import type { Life, LifeOptions } from './life.types';

const GOING_ON: ReadonlySet<RoomStatus> = new Set(['connecting', 'connected', 'reconnecting']);

export function createLife({ ask, changed, over }: LifeOptions): Life {
  let status: RoomStatus = 'connecting';
  const isOver = () => !GOING_ON.has(status);

  const to = (next: RoomStatus) => {
    if (isOver() || next === status) return;
    status = next;
    if (isOver()) over();
    changed();
  };
  const dropped = async (reason: string | undefined): Promise<void> => {
    to('reconnecting');
    to(await endOf(reason, ask));
  };
  const TURNS: Readonly<Record<string, (reason?: string) => void>> = {
    CONNECTED: () => to('connected'),
    RECONNECTING: () => to('reconnecting'),
    DISCONNECTED: (reason) => void dropped(reason),
  };
  const verdict = (next: RoomStatus | null): boolean => {
    if (next) to(next);
    return next !== null;
  };

  return {
    status: () => status,
    isOver,
    connected: () => to('connected'),
    // Before the join is through, its own promise says how it went.
    turned: (state, reason) => {
      if (status !== 'connecting') TURNS[state]?.(reason);
    },
    refused: (error) => verdict(verdictOf(error)),
    explain: async () => verdict(await askVerdict(ask)),
    left: () => to('ended'),
  };
}
