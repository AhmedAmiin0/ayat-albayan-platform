import type { ReactNode } from 'react';
import type { ValuesSearch } from '@/features/platform/settings/values/values-search';

export interface ValuesViewProps {
  search: ValuesSearch;
  onSearch: (next: ValuesSearch) => void;
  /** The leave-page guard (router-bound; the route passes it), given the unsaved rows' names. */
  renderGuard?: (names: string[]) => ReactNode;
}
