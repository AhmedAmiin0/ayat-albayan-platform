import type { CoverRow } from '@ab/shared';
import type { Ref } from 'react';
import type { ScrollView } from 'react-native';
import type { ReadState } from '@/core/lib/query/read-state';

export interface LeaveScreenView {
  bodyRef: Ref<ScrollView>;
  /** Another lesson is on screen: it is read from its top. */
  toTop: () => void;
  timeOffId: string;
  /** null once `rows` may be shown. */
  state: ReadState | null;
  rows: readonly CoverRow[];
  /** Whose leave it is, while a lesson names the teacher. */
  subtitle: string | undefined;
  refreshing: boolean;
  refresh: () => void;
  back: () => void;
}
