export interface CancelBody {
  reason?: string;
}

export interface CancelPackageDialogProps {
  /** The package: its booked lessons are counted in the confirmation. */
  subscriptionId: string;
  label: string;
  /** The booked lessons the API cancelled with the package (admin or sales cancel). */
  cancel: (body: CancelBody) => Promise<number>;
  /** What a cancel makes stale (default MONEY_KEY: the admin's money; the sales chat passes its own). */
  staleKey?: readonly unknown[];
  onClose: () => void;
  onDone: (message: string) => void;
}
