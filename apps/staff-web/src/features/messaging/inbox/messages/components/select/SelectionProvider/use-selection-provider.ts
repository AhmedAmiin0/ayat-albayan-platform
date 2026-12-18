import type { MessageView } from '@ab/shared';
import { useState } from 'react';
import { toggled } from '@/features/messaging/inbox/messages/components/select/select.helpers';
import type {
  Selection,
  SelectNotice,
} from '@/features/messaging/inbox/messages/components/select/select.types';

/** The chat's picked messages (null: not selecting) and the toast left after the mode ends. */
export function useSelectionProvider() {
  const [picked, setPicked] = useState<ReadonlyMap<string, MessageView> | null>(null);
  const [notice, setNotice] = useState<SelectNotice | null>(null);
  const selection: Selection = {
    on: picked !== null,
    picked: picked ?? new Map(),
    start: (m) => setPicked(new Map([[m.id, m]])),
    toggle: (m) => setPicked(toggled(picked ?? new Map(), m)),
    finish: (said) => {
      setPicked(null);
      setNotice(said ?? null);
    },
  };
  return { selection, notice, dismiss: () => setNotice(null) };
}
