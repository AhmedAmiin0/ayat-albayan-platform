import type { ReactNode, Ref } from 'react';
import type { ScrollView } from 'react-native';

export interface RefreshPageProps {
  title: string;
  subtitle?: string | undefined;
  onBack: () => void;
  refreshing: boolean;
  /** The page has no live updates of its own, so pulling down reads it again. */
  onRefresh: () => void;
  /** The scrolling body, for a screen whose own step must start at its top. */
  ref?: Ref<ScrollView>;
  children: ReactNode;
}
