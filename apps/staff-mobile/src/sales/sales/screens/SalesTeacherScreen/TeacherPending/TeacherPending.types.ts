import type { ReactNode } from 'react';

export interface TeacherPendingProps {
  back: ReactNode;
  failed: boolean;
  loaded: boolean;
  onRetry: () => void;
}
