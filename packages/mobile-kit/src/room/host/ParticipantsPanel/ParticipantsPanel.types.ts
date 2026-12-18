import type { RoomBoard } from '@ab/client-core/board';
import type { RoomPresence } from '@ab/schedule';
import type { useHostPanel } from '../use-host-panel';

export interface ParticipantsPanelProps {
  panel: ReturnType<typeof useHostPanel>;
  onClose: () => void;
  /** Who the lesson says is inside: a family-link guest's role in words. */
  presence: readonly RoomPresence[];
  /** Here while in the room because the header has no space for it. */
  onBrowser: (() => void) | null;
  /** The sheet is up (kept mounted, so it slides in and out). */
  open: boolean;
  /** The per-person board writing switch; null with the phone board switch off. */
  board: RoomBoard | null;
}
