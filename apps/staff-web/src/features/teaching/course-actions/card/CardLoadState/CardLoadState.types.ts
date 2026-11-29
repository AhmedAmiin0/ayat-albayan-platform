import type { QueryStateKind } from '@ab/web-kit';

export interface CardLoadStateProps {
  state: QueryStateKind;
  onRetry: () => void;
}
