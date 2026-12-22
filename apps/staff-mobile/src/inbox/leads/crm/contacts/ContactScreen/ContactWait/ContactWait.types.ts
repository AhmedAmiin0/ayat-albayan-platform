/** Off (switch or key), the read under way, not found (404), or a failed read (network…). */
export type ContactWaitState = 'off' | 'loading' | 'missing' | 'failed';

export interface ContactWaitProps {
  state: ContactWaitState;
  onRetry: () => void;
}
