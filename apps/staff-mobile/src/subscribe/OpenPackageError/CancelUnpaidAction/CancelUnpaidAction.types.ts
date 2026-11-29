import type { QueryKey } from '@tanstack/react-query';

/** Cancels the package that is in the way (an unpaid one made by mistake). */
export interface CancelUnpaid {
  /** The cancel call of that package. */
  cancel: (id: string) => (body: { reason?: string }) => Promise<unknown>;
  /** The reads that cancel makes stale. */
  stale: readonly QueryKey[];
  /** The cancel went through: the screen clears the failed save so the form can be sent again. */
  onDone: () => void;
}

export interface CancelUnpaidActionProps {
  /** The package in the way. */
  id: string;
  /** Absent when the screen cannot cancel packages: nothing shows. */
  cancelUnpaid?: CancelUnpaid | undefined;
}
