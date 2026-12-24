import { useState } from 'react';
import { Platform } from 'react-native';
import { useLater } from '@/core/lib/later';
import { dealSavedText } from '@/inbox/leads/pipeline/deal-words';

/** iOS presents one sheet at a time: the notice shows once the new-deal sheet has slid away. */
const AFTER_SHEET_MS = Platform.OS === 'ios' ? 350 : 0;

/** The new-deal sheet: open, close, and after a save it closes first, then says so. */
export function useDealCreate(say: (text: string) => void) {
  const later = useLater(AFTER_SHEET_MS);
  const [creating, setCreating] = useState(false);
  return {
    creating,
    openCreate: () => setCreating(true),
    closeCreate: () => setCreating(false),
    saved: (title: string) => {
      setCreating(false);
      later(() => say(dealSavedText(title)));
    },
  };
}
