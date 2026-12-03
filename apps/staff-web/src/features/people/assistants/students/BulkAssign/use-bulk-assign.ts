import { useState } from 'react';
import { t } from '@ab/web-kit';
import type { BulkAssignProps } from './BulkAssign.types';

export function useBulkAssign({ pick, onDone }: BulkAssignProps) {
  const [open, setOpen] = useState(false);
  return {
    visible: pick.enabled && pick.ids.length > 0,
    label: t.assistants.brought.bulk.replace('{count}', String(pick.ids.length)),
    ids: pick.ids,
    open,
    show: () => setOpen(true),
    close: () => setOpen(false),
    done: (message: string) => {
      setOpen(false);
      pick.clear();
      onDone(message);
    },
  };
}
