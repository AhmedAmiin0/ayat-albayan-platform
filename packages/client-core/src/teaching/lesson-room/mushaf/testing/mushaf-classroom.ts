import { connectMushaf, createMemoryMushafRoom } from '../room';
import { createMushafStore, type MushafSaved, type MushafStore } from '../store';
import type { MushafSender } from '../model';

interface JoinOptions {
  page?: number;
  saved?: MushafSaved;
  /** What this joiner sends is lost for this long, as right after a LiveKit full reconnect. */
  lostForMs?: number;
}

/** A memory room where each joiner gets a store already connected to it. */
export function aClassroom() {
  const room = createMemoryMushafRoom();
  const offs = new Map<MushafStore, () => void>();
  const connect = (mushaf: MushafStore, lostForMs?: number) =>
    offs.set(mushaf, connectMushaf(mushaf, room.join(mushaf.me, { lostForMs: lostForMs ?? 0 })));
  const join = (who: MushafSender, options: JoinOptions = {}): MushafStore => {
    const mushaf = createMushafStore(who, options.page, options.saved);
    connect(mushaf, options.lostForMs);
    return mushaf;
  };
  /** The same viewer drops off the room and comes back on a new channel. */
  const rejoin = (mushaf: MushafStore, lostForMs = 0) => {
    offs.get(mushaf)?.();
    room.leave(mushaf.me.identity);
    connect(mushaf, lostForMs);
  };
  return { room, join, rejoin };
}
