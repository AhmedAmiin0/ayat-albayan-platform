import type { StaffFile } from '@ab/shared';
import type { RefObject } from 'react';

export interface StaffFileHeadProps {
  person: StaffFile;
  /** Takes the focus when a change removed the button that had it. */
  titleRef: RefObject<HTMLDivElement | null>;
  /** null: this caller changes nothing. */
  onEdit: (() => void) | null;
  /** null also once the work has ended. */
  onEnd: (() => void) | null;
  /** null also while the file holds anything. */
  onRemove: (() => void) | null;
}
