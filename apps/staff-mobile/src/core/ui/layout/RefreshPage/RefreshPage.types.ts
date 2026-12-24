import type { ReactNode } from 'react';

export interface RefreshPageProps {
  title: string;
  subtitle?: string | undefined;
  onBack: () => void;
  refreshing: boolean;
  /** The page has no live updates of its own, so pulling down reads it again. */
  onRefresh: () => void;
  children: ReactNode;
}
