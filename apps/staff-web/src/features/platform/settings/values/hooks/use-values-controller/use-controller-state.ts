import { useState } from 'react';
import type { ControllerState } from './controller-parts.types';
import type { History, PendingConfirm, SavedNote } from './use-values-controller.types';

export function useControllerState(): ControllerState {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [note, setNote] = useState<SavedNote | null>(null);
  const [history, setHistory] = useState<History>({});
  const [said, setSaid] = useState('');
  return { pending, setPending, note, setNote, history, setHistory, said, setSaid };
}
