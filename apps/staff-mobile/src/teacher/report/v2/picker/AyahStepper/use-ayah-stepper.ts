import { useState } from 'react';
import type { AyahStepperProps } from './AyahStepper.types';

export function useAyahStepper(props: AyahStepperProps) {
  const { label, value, onChange, onPending, disabled } = props;
  // What is typed, for the value it was typed over: a new value (a step, a clamp) shows itself.
  const [draft, setDraft] = useState({ base: value, text: String(value) });
  const text = draft.base === value ? draft.text : String(value);
  const setText = (next: string) => setDraft({ base: value, text: next });
  const typeText = (next: string) => {
    setText(next);
    onPending?.(next);
  };
  const apply = (next: number) => {
    onPending?.(null);
    onChange(next);
  };
  const commit = () => {
    const digits = text.replace(/\D/g, '');
    onPending?.(null);
    if (digits !== '' && Number(digits) !== value) onChange(Number(digits));
    setText(String(value));
  };
  return {
    label,
    disabled,
    text,
    typeText,
    commit,
    dec: () => apply(value - 1),
    inc: () => apply(value + 1),
  };
}
