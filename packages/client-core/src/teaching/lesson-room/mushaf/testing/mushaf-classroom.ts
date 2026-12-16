import { connectMushaf, createMemoryMushafRoom } from '../room';
import { createMushafStore, type MushafStore } from '../store';
import type { MushafSender } from '../model';

/** A memory room where each joiner gets a store already connected to it. */
export function aClassroom() {
  const room = createMemoryMushafRoom();
  const join = (who: MushafSender, page?: number): MushafStore => {
    const mushaf = createMushafStore(who, page);
    connectMushaf(mushaf, room.join(who));
    return mushaf;
  };
  return { room, join };
}
