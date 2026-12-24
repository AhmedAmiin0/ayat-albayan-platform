import type { ReadState } from '@/core/lib/query/read-state.types';

export interface ReadWaitProps {
  state: ReadState;
  /** Said when the part is off, and for a 404 without words of its own. */
  off: string;
  missing?: string;
  onRetry: () => void;
}
