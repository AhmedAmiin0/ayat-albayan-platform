import type { StaleWrite } from '@ab/client-core';
import { useState } from 'react';
import { hrErrorText } from './hr-error-text';
import { useHrWrite } from './use-hr-write';

interface SwitchPress<I> {
  id: string;
  on: boolean;
  input: I;
}

/**
 * The switches of one list, each saved at once: it shows the state being saved and takes no
 * second press meanwhile, while the others stay free. A refusal goes back to what is stored.
 */
export function useSwitchSaves<I, O>(write: StaleWrite<I, O>, onAnswer?: (out: O) => void) {
  const { mutateAsync } = useHrWrite(write, onAnswer);
  const [saving, setSaving] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [error, setError] = useState<unknown>(null);
  const save = async ({ id, on, input }: SwitchPress<I>) => {
    if (saving.has(id)) return;
    setError(null);
    setSaving((others) => new Map(others).set(id, on));
    await mutateAsync(input).catch(setError);
    setSaving((others) => new Map([...others].filter(([other]) => other !== id)));
  };
  return {
    shown: (id: string, stored: boolean) => saving.get(id) ?? stored,
    press: (press: SwitchPress<I>) => void save(press),
    error: hrErrorText(error),
  };
}
