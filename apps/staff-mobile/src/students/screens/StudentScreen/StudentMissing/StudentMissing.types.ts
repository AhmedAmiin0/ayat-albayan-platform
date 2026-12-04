import type { ReactNode } from 'react';

export interface StudentMissingProps {
  failed: boolean;
  notFound: boolean;
  onRetry: () => void;
  leading: ReactNode;
}
