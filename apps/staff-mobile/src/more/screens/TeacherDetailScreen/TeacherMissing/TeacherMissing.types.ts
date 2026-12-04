import type { ReactNode } from 'react';

export interface TeacherMissingProps {
  back: ReactNode;
  failed: boolean;
  missing: boolean;
  onRetry: () => void;
}
