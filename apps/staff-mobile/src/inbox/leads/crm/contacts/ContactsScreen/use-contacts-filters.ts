import type { CrmContactFilters } from '@ab/shared';
import { useState } from 'react';
import type { ContactsToolbarProps } from './ContactsToolbar/ContactsToolbar.types';

/** How many filters past the view are set (the filter button's count). */
const setCount = (f: CrmContactFilters): number =>
  [f.tag, f.channel, f.stage, f.owner, f.field].filter((v) => v !== undefined).length;

type SheetName = 'filters' | 'views';

const ALL: CrmContactFilters = { view: 'all' };

/**
 * The view chip, the search, the sheets' filters; a sheet opens on a fresh copy (its key), and the
 * search box starts over on the picked view's text (its key) when a chip is picked.
 */
export function useContactsFilters() {
  const [filters, setFilters] = useState<CrmContactFilters>(ALL);
  const [chip, setChip] = useState('all');
  const [picks, setPicks] = useState(0);
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [opened, setOpened] = useState(0);
  const show = (next: SheetName) => {
    setOpened((n) => n + 1);
    setSheet(next);
  };
  const pickChip = (value: string, next: CrmContactFilters) => {
    setChip(value);
    setPicks((n) => n + 1);
    setFilters(next);
  };
  const toolbar: ContactsToolbarProps = {
    searchKey: String(picks),
    query: filters.q ?? '',
    onSearch: (q) => setFilters((f) => ({ ...f, q: q === '' ? undefined : q })),
    chip,
    filters,
    onChip: pickChip,
    setCount: setCount(filters),
    onFilters: () => show('filters'),
    onViews: () => show('views'),
  };
  return {
    filters,
    toolbar,
    sheet,
    sheetKey: String(opened),
    closeSheet: () => setSheet(null),
    applyFilters: (next: CrmContactFilters) => {
      setSheet(null);
      setFilters({ ...next, q: filters.q });
    },
    /** A deleted view leaves the list on «الكل». */
    toAll: () => pickChip('all', ALL),
  };
}
