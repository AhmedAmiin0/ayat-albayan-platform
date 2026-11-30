export interface UnpaidCancel {
  /** The unpaid package being cancelled; null while none is. */
  id: string | null;
  ask: (id: string) => void;
  close: () => void;
  /** After the cancel: closes and clears the failed save that named the package. */
  done: () => void;
}
