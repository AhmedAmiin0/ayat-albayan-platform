import { useState } from 'react';
import { contactLine, contactName } from '@/features/messaging/contacts/api';
import type { MergeDialogProps } from './MergeDialog.types';

/** The contact that stays is picked; the other one goes into it. */
export function useMergeDialog({ rows, onMerge }: MergeDialogProps) {
  const [kept, setKept] = useState(rows[0]?.id ?? '');
  const merged = rows.find((r) => r.id !== kept)?.id ?? '';
  return {
    options: rows.map((r) => ({ value: r.id, label: contactName(r), detail: contactLine(r) })),
    kept,
    setKept,
    merge: () => onMerge(kept, merged),
  };
}
