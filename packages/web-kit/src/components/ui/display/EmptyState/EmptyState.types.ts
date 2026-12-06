import type { ReactNode } from 'react';

export interface EmptyStateProps {
  /** Amiri title from i18n. */
  title: string;
  /** One sentence saying how the list fills. */
  children?: ReactNode;
  /** One primary action, e.g. <Button>{t.students.add}</Button>. */
  action?: ReactNode;
  className?: string;
}
