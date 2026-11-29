import type { ReactNode } from 'react';

export interface OpenPackageAlertProps {
  /** The failed save's error. */
  error: unknown;
  /** What the form says for any other failure. */
  text: string;
  /** The way to the open package the save collided with (its id): a link or a button; optional. */
  action?: (id: string) => ReactNode;
  /** Puts the first allowed day into the form's start date; absent when the user cannot set it. */
  onStartFrom?: ((from: string) => void) | undefined;
  /** Opens the cancel of an unpaid package (the twin of a duplicate, or the one in the way). */
  onCancelUnpaid?: (id: string) => void;
}
