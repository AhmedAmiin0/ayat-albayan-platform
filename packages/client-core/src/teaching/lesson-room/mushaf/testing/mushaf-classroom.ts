import { connectMushaf, createMemoryMushafRoom } from '../room';
import { createMushafStore, type MushafSaved, type MushafStore } from '../store';
import type { MushafSender } from '../model';

export interface JoinOptions {
  page?: number;
  saved?: MushafSaved;
}

/** A memory room where each joiner gets a store already connected to it. */
export function aClassroom() {
  const room = createMemoryMushafRoom();
  const join = (who: MushafSender, options: JoinOptions = {}): MushafStore => {
    const mushaf = createMushafStore(who, options.page, options.saved);
    connectMushaf(mushaf, room.join(who));
    return mushaf;
  };
  return { room, join };
}
