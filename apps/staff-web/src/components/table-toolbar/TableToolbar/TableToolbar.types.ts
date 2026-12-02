import type { ReactNode } from 'react';
import type { FilterChip } from '@/components/table-toolbar/types';

export interface TableToolbarProps {
  /** The one search box (page search or a column's text filter). */
  search?: ReactNode;
  /** No filter button without fields. */
  fields?: ReactNode;
  chips: FilterChip[];
  onClearAll: () => void;
  resultCount?: number | undefined;
  /** At the inline-end of the row (e.g. the page's primary action). */
  end?: ReactNode;
  /** In a narrow column the filter is an icon with its name kept for screen readers. */
  compact?: boolean;
}
