import type { FieldControlProps } from '@ab/web-kit';

export interface StepperValueProps {
  control: FieldControlProps;
  value: number;
  min: number;
  max: number;
  /** false: the value is shown, never typed. */
  typed: boolean;
  set: (n: number) => void;
}
