import type { ReactNode, Ref } from 'react';
import type { ScrollView } from 'react-native';

export interface RefreshPageProps {
  title: string;
  subtitle?: string | undefined;
  onBack: () => void;
  /** Something is being sent: leaving waits for the answer, so a failure is always told. */
  busy?: boolean;
  /** The person's own pull (`usePullRefresh`), never a read that starts by itself. */
  refreshing: boolean;
  /** Pulling down reads the page again, for a live update that was missed. */
  onRefresh: () => void;
  /** The scrolling body, for a screen whose own step must start at its top. */
  ref?: Ref<ScrollView>;
  children: ReactNode;
}
