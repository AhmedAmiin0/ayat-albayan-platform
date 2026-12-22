import type { CrmContactRow } from '@ab/shared';
import { useState } from 'react';
import { shownToggled, toggled } from './selection';

/** The picked rows (the bar needs their names); they outlive a search, filter or page. */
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
    toggleShown: (shown: readonly CrmContactRow[]) => setPicked((now) => shownToggled(now, shown)),
  };
}
