import type { RoomPhase } from '../../model/room-phase';
import type { MediaWish } from '../../model/room-types';
import type { Refusal } from '../../model/mic';
import { useAutoJoin } from './use-auto-join';
import type { Wish } from './wish.types';

interface EntryInput {
  phase: RoomPhase;
  wish: Wish;
  /** What the preview shows as on, and what it names as refused. */
  preview: { on: MediaWish; refusal: Refusal | null };
  /** The phone's question is still open: its «allow» counts for this join. */
  asking: () => Promise<unknown> | null;
  join: (wanted: MediaWish) => Promise<void>;
}

/** The two ways into the room: by itself where the choice is known, and the join button. */
export function useEntry({ phase, wish, preview, asking, join }: EntryInput) {
  const enter = (wanted: MediaWish) => {
    wish.enter(preview.on.cam);
    return join(wanted);
  };
  useAutoJoin({
    phase,
    wish,
    refused: preview.refusal !== null,
    join: () => void enter({ ...wish.known, cam: wish.known.cam && preview.on.cam }),
  });
  return () => {
    wish.confirm(preview.on.cam);
    const cam = preview.on.cam || (asking() !== null && wish.wanted.cam);
    return enter({ ...wish.wanted, cam });
  };
}
