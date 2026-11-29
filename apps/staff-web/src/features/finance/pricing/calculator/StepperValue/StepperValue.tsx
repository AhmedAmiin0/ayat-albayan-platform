import { Input } from '@ab/web-kit';
import type { StepperValueProps } from './StepperValue.types';

export function StepperValue({ control, value, min, max, typed, set }: StepperValueProps) {
  if (!typed)
    return (
      <output
        {...control}
        aria-live="polite"
        dir="ltr"
        className="w-12 text-center font-semibold tabular-nums text-ink"
      >
        {value}
      </output>
    );
  return (
    <Input
      {...control}
      type="number"
      inputMode="numeric"
      dir="ltr"
      min={min}
      max={max}
      value={value}
      onChange={(e) => {
        const n = Number.parseInt(e.target.value, 10);
        if (Number.isInteger(n)) set(n);
      }}
      className="w-20 text-center tabular-nums [&[dir=ltr]]:text-center"
    />
  );
}
