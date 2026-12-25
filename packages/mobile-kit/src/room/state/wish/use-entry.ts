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
  join: (wanted: MediaWish) => Promise<void>;
}

/** The two ways into the room: by itself where the choice is known, and the join button. */
export function useEntry({ phase, wish, preview, join }: EntryInput) {
  const enter = (wanted: MediaWish) => {
    wish.enter(preview.on.cam);
    return join(wanted);
  };
  useAutoJoin({
    phase,
    wish,
    refused: preview.refusal !== null,
    join: () => void enter(wish.known),
  });
  return () => {
    wish.confirm(preview.on.cam);
    return enter(wish.wanted);
  };
}
