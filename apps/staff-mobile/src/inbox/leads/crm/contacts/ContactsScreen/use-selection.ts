import type { CrmContactRow } from '@ab/shared';
import { useState } from 'react';

const toggled = (now: readonly CrmContactRow[], row: CrmContactRow): CrmContactRow[] =>
  now.some((p) => p.id === row.id) ? now.filter((p) => p.id !== row.id) : [...now, row];

/** The picked rows (the bar needs their names to merge two); off clears them. */
export function useSelection() {
  const [on, setOn] = useState(false);
  const [picked, setPicked] = useState<readonly CrmContactRow[]>([]);
  const has = (row: CrmContactRow) => picked.some((p) => p.id === row.id);
  return {
    on,
    picked,
    has,
    start: () => setOn(true),
    stop: () => {
      setOn(false);
      setPicked([]);
    },
    clear: () => setPicked([]),
    toggle: (row: CrmContactRow) => setPicked((now) => toggled(now, row)),
  };
}
