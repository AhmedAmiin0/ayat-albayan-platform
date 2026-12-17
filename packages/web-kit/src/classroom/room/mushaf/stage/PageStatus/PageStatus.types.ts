export interface PageStatusProps {
  /** The read failed: the message and a retry, else the loading line. */
  failed: boolean;
  onRetry: () => void;
}
