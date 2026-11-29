export interface LinkSaveAlertProps {
  /** The failed link create's error. */
  error: unknown;
  /** Puts the first allowed day into the form; absent when the user cannot set it. */
  onStartFrom?: ((from: string) => void) | undefined;
  onCancelUnpaid: (id: string) => void;
}
