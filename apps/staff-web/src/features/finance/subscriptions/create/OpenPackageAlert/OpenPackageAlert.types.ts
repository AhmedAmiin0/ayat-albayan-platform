import type { ReactNode } from 'react';

export interface OpenPackageAlertProps {
  /** The failed save's error. */
  error: unknown;
  /** What the form says for any other failure. */
  text: string;
  /** The way to the open package the save collided with (its id): a link or a button. */
  action: (id: string) => ReactNode;
}
