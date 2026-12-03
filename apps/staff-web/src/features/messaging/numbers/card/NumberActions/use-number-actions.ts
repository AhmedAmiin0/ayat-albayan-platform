import { useState } from 'react';
import { numberErrorText } from '@/features/messaging/numbers/form/number-errors';
import { deleteNumber, updateNumber } from '@/features/messaging/numbers/numbers-api';
import { useNumbersMutation } from '@/features/messaging/numbers/use-numbers-mutation';
import { toggleAsk } from '@/features/messaging/numbers/card/enable-ask';
import type { NumberActionsProps, NumberAsk, NumberPatch } from './NumberActions.types';

const errorOf = (m: { isError: boolean; error: unknown }) =>
  m.isError ? numberErrorText(m.error) : null;

export function useNumberActions({ view }: NumberActionsProps) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [asking, setAsking] = useState<NumberAsk | null>(null);
  const patch = useNumbersMutation(updateNumber, { onDone: () => setAsking(null) });
  const remove = useNumbersMutation(deleteNumber, { onDone: () => setDeleting(false) });
  const set = (body: NumberPatch) => patch.mutate({ id: view.id, body });
  const ask = (body: NumberPatch, text: string) => {
    patch.reset();
    setAsking({ body, text });
  };
  const patchError = errorOf(patch);
  return {
    editing,
    deleting,
    asking,
    ask,
    setLater: (body: NumberPatch) => () => set(body),
    patching: patch.isPending,
    removing: remove.isPending,
    rowError: asking ? null : patchError,
    askError: patchError,
    removeError: errorOf(remove),
    edit: setEditing,
    setDeleting,
    closeAsk: () => setAsking(null),
    remove: () => remove.mutate(view.id),
    toggle: () => {
      const text = toggleAsk(view);
      const body = { enabled: !view.enabled };
      if (text === null) set(body);
      else ask(body, text);
    },
  };
}
