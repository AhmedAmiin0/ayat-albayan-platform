import type { QueryKey } from '@tanstack/react-query';

export interface CancelBody {
  reason?: string;
  /** The booked lessons the person saw; the API refuses a cancel whose count is stale. */
  lessons?: number;
}

export interface CancelPackageProps {
  /** The package; the booked lessons that go with it are read for this id. */
  subscriptionId: string;
  /** The admin's cancel or the one of her own student's package. */
  cancel: (body: CancelBody) => Promise<unknown>;
  /** The reads a cancel makes stale (the balance, the list, her family's owed packages). */
  stale: readonly QueryKey[];
  /** The button that opens the confirmation; the default is the cancel action. */
  actionLabel?: string;
  /** Gets the number of booked lessons the cancel cancelled with the package. */
  onDone?: (cancelledLessons: number) => void;
}
