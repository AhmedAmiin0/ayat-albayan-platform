import { Field, Icon, IconButton, t } from '@ab/web-kit';
import { StepperValue } from './StepperValue';

export interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  hint?: string | undefined;
  stepLabels?: { less: string; more: string } | undefined;
  /** false: the value is shown, never typed (only the buttons change it). */
  typed?: boolean | undefined;
}

/** Typing works unless `typed` is false, and is clamped to [min, max]. */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  hint,
  stepLabels,
  typed = true,
}: StepperProps) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  const names = stepLabels ?? { less: t.pricing.decrease, more: t.pricing.increase };
  return (
    <Field label={label} hint={hint}>
      {(control) => (
        <div role="group" aria-label={label} className="flex items-center gap-1.5">
          <IconButton
            label={names.less}
            disabled={value <= min}
            onClick={() => set(value - 1)}
            className="border border-input"
          >
            <Icon name="minus" />
          </IconButton>
          <StepperValue
            control={control}
            value={value}
            min={min}
            max={max}
            typed={typed}
            set={set}
          />
          <IconButton
            label={names.more}
            disabled={value >= max}
            onClick={() => set(value + 1)}
            className="border border-input"
          >
            <Icon name="plus" />
          </IconButton>
        </div>
      )}
    </Field>
  );
}
