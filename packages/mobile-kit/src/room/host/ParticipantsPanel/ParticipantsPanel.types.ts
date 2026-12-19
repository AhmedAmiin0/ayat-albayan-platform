import type { RoomBoard } from '@ab/client-core/board';
import type { RoomPresence } from '@ab/schedule';
import type { ReactNode } from 'react';
import type { RoomBookPerm } from '../host-types';
import type { useHostPanel } from '../use-host-panel';
import type { RoomVideo } from '../../video';

export interface ParticipantsPanelProps {
  panel: ReturnType<typeof useHostPanel>;
  onClose: () => void;
  /** Who the lesson says is inside: a family-link guest's role in words. */
  presence: readonly RoomPresence[];
  /** Here while in the room because the header has no space for it. */
  onBrowser: (() => void) | null;
  /** The sheet is up (kept mounted, so it slides in and out). */
  open: boolean;
  /** A leader while a book is on the stage; null or absent: no book switch on any row. */
  bookPerm?: RoomBookPerm | null | undefined;
  /** The room's video: a family seat's row gets the «Play a video for everyone» switch. */
  video?: RoomVideo | undefined;
  /** The per-person board writing switch; null with the phone board switch off. */
  board: RoomBoard | null;
  /** The app's ring buttons for whoever is not in yet; absent: none (the family room). */
  ring?: ReactNode;
}
