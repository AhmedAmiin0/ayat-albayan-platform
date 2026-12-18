import type { RoomBoard } from '@ab/client-core/board';
import type { RoomPresence } from '@ab/schedule';
import type { ReactNode } from 'react';
import type { RoomBookPerm } from '../../host/host-types';
import type { useHostPanel } from '../../host/use-host-panel';
import type { RoomVideo } from '../../video';

/** The one panel open over the room's foot, if any. */
export type SheetName = 'people' | 'leave' | 'chatLocked';

export interface LiveSheetProps {
  which: SheetName | null;
  panel: ReturnType<typeof useHostPanel>;
  onClose: () => void;
  onLeave: () => void;
  presence: readonly RoomPresence[];
  onBrowser: (() => void) | null;
  /** The leader's book permission switch on family rows; null hides it. */
  bookPerm: RoomBookPerm | null;
  video?: RoomVideo | undefined;
  /** The board whose writers the staff pick per person; null with the switch off. */
  board: RoomBoard | null;
  ring?: ReactNode;
}
