import { t } from '@ab/web-kit';
import type { SortState } from './HeadLabel.types';

export const SORT_HINT = { asc: t.table.sortAsc, desc: t.table.sortDesc, none: t.table.sortNone };
export const SORT_ICON = { asc: 'arrow-up', desc: 'arrow-down', none: 'arrows-up-down' } as const;

/** The column's sort now; an unsorted or unsortable column reads as none. */
export const sortNow = (state: SortState | null): keyof typeof SORT_HINT =>
  state?.dir || 'none';
