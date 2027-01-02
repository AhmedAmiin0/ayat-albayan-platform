import type { StaleWrite } from '@ab/client-core';
import { useState } from 'react';
import { hrErrorText, useHrWrite } from '@/features/people/staff/api';

interface SwitchPress<I> {
  id: string;
  on: boolean;
  input: I;
}

/**
 * The switches of one list, each saved at once: it shows the state being saved and takes no
 * second press meanwhile, while the others stay free. A refusal goes back to what is stored, and
 * its reason belongs beside that switch: the top of a long list may be out of sight.
 */
export function useSwitchSaves<I, O>(write: StaleWrite<I, O>, onAnswer?: (out: O) => void) {
  const { mutateAsync } = useHrWrite(write, onAnswer);
  const [saving, setSaving] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [errors, setErrors] = useState<ReadonlyMap<string, unknown>>(new Map());
  const save = async ({ id, on, input }: SwitchPress<I>) => {
    if (saving.has(id)) return;
    setErrors(new Map());
    setSaving((others) => new Map(others).set(id, on));
    await mutateAsync(input).catch((error: unknown) =>
      setErrors((others) => new Map(others).set(id, error)),
    );
    setSaving((others) => new Map([...others].filter(([other]) => other !== id)));
  };
  return {
    shown: (id: string, stored: boolean) => saving.get(id) ?? stored,
    press: (press: SwitchPress<I>) => void save(press),
    errorOf: (id: string) => hrErrorText(errors.get(id) ?? null),
  };
}
