import type { CrmContactFilters, CrmContactRow } from '@ab/shared';
import { useState } from 'react';
import { allPicked, togglePicked } from './contacts-page.helpers';

const START: CrmContactFilters = { view: 'all' };

/** The list's filters, the saved view they came from, the keyset cursors walked and the picks. */
export function useListState() {
  const [filters, setFilters] = useState<CrmContactFilters>(START);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [cursors, setCursors] = useState<readonly string[]>([]);
  const [picked, setPicked] = useState<readonly CrmContactRow[]>([]);
  const show = (next: CrmContactFilters, saved: string | null) => {
    setFilters(next);
    setSavedId(saved);
    setCursors([]);
    setPicked([]);
  };
  const walk = (next: readonly string[]) => {
    setCursors(next);
    setPicked([]);
  };
  return {
    filters,
    savedId,
    cursors,
    picked,
    show,
    patch: (p: Partial<CrmContactFilters>) => show({ ...filters, ...p }, null),
    walk,
    prev: () => walk(cursors.slice(0, -1)),
    toggle: (row: CrmContactRow) => setPicked(togglePicked(picked, row)),
    toggleAll: (rows: readonly CrmContactRow[]) => setPicked(allPicked(picked, rows) ? [] : rows),
    clearPicked: () => setPicked([]),
  };
}
