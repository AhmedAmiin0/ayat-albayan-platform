export interface ProfileUnavailableProps {
  /** null while the first read runs. */
  error: unknown;
  onRetry: () => void;
}

export type ProfileGap = 'loading' | 'missing' | 'failed';
