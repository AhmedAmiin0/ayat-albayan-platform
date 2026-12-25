import type { RefObject } from 'react';

export interface StaffActionsProps {
  /** The name of the page: takes the focus when a dialog closes and its button has left. */
  titleRef: RefObject<HTMLElement | null>;
  /** Opens the file of somebody just added. */
  onOpen: (staffId: string) => void;
}
