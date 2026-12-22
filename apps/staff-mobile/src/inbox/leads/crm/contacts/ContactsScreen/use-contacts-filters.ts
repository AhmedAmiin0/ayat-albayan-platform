import type { CrmContactFilters } from '@ab/shared';
import { useState } from 'react';
import type { ContactsToolbarProps } from './ContactsToolbar/ContactsToolbar.types';

/** How many filters past the view are set (the filter button's count). */
const setCount = (f: CrmContactFilters): number =>
  [f.tag, f.channel, f.stage, f.owner, f.field].filter((v) => v !== undefined).length;

type SheetName = 'filters' | 'views';

/** The view chip, the search text, the sheets' filters; a sheet opens on a fresh copy (its key). */
export function useContactsFilters() {
  const [filters, setFilters] = useState<CrmContactFilters>({ view: 'all' });
  const [chip, setChip] = useState('all');
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [opened, setOpened] = useState(0);
  const show = (next: SheetName) => {
    setOpened((n) => n + 1);
    setSheet(next);
  };
  const toolbar: ContactsToolbarProps = {
    text,
    onText: setText,
    onSearch: () => setFilters((f) => ({ ...f, q: text.trim() || undefined })),
    chip,
    onChip: (value, next) => {
      setChip(value);
      setText(next.q ?? '');
      setFilters(next);
    },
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
  };
}
