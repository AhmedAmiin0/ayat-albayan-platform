import type { CancelUnpaid } from '@/subscribe/OpenPackageError/CancelUnpaidAction';

export interface OpenPackageErrorProps {
  /** The failed save's error. */
  error: unknown;
  /** What the screen says for any other failure. */
  text: string;
  /** Opens the open package the save collided with (its id). */
  onOpen: (id: string) => void;
  /** Sets the form's start day to the first allowed one; absent when the start cannot be set. */
  onStartFrom?: (from: string) => void;
  /** Makes a card link for the open package the save collided with; absent: no such button. */
  onLink?: (id: string) => void;
  /** Absent when the screen cannot cancel packages. */
  cancelUnpaid?: CancelUnpaid;
}
