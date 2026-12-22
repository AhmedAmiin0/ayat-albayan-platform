export interface ContactWaitProps {
  state: 'off' | 'loading' | 'failed';
  onRetry: () => void;
}
