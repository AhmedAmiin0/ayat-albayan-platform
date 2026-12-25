import { t } from '@ab/web-kit';
import type { ChangeEvent } from 'react';
import type { WaitFieldsProps } from './WaitFields.types';

const w = t.crm.automations;
const modes = [
  { value: 'minutes', label: w.minutes },
  { value: 'until_hour', label: w.untilHour },
];

export function waitFieldsOf({ step, onChange }: WaitFieldsProps) {
  const minutes = step.span.kind === 'minutes';
  const amount = step.span.kind === 'minutes' ? step.span.minutes : step.span.hour;
  const setMode = (mode: string) =>
    onChange({
      ...step,
      span:
        mode === 'until_hour' ? { kind: 'until_hour', hour: 9 } : { kind: 'minutes', minutes: 60 },
    });
  const setAmount = (e: ChangeEvent<HTMLInputElement>) => {
    const n = Number(e.target.value);
    onChange({
      ...step,
      span: minutes ? { kind: 'minutes', minutes: n } : { kind: 'until_hour', hour: n },
    });
  };
  return {
    mode: step.span.kind,
    modes,
    setMode,
    amount,
    setAmount,
    label: minutes ? w.minutes : w.hour,
    min: minutes ? 5 : 0,
    max: minutes ? 43_200 : 23,
  };
}
