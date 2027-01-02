import type { Presses, PressMemory } from './press-memory.types';

interface Last {
  room: string | null;
  presses: Presses;
}
const NONE: Last = { room: null, presses: {} };

export function pressMemory(): PressMemory {
  let last = NONE;
  const of = (room: string): Presses => (last.room === room ? last.presses : {});
  return {
    of,
    keep: (room, presses) => void (last = { room, presses: { ...of(room), ...presses } }),
    forget: () => void (last = NONE),
  };
}
