import { Input } from '@ab/web-kit';
import type { StepperValueProps } from './StepperValue.types';
import { setTyped } from './stepper-value.helpers';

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
      onChange={(e) => setTyped(e.target.value, set)}
      className="w-20 text-center tabular-nums [&[dir=ltr]]:text-center"
    />
  );
}
