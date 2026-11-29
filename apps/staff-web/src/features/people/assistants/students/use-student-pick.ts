import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';

export interface PickColumn {
  isPicked: (id: string) => boolean;
  toggle: (id: string) => void;
}

export interface StudentPick {
  /** Only an admin who may write assistant pay can pick. */
  enabled: boolean;
  ids: readonly string[];
  /** Undefined when picking is off: the table then has no extra column. */
  column: PickColumn | undefined;
  clear: () => void;
}

/** Selection is kept while paging. */
export function useStudentPick(): StudentPick {
  const enabled = usePermissions().can('assistantpay.write');
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const clear = () => setPicked(new Set());
  const column = enabled ? { isPicked: (id: string) => picked.has(id), toggle } : undefined;
  return { enabled, ids: [...picked], column, clear };
}
