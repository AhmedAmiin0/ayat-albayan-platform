import type { StepShape } from './WizardSteps.types';

/** Done, here, still to come. */
export function shapeOf(i: number, current: number): StepShape {
  if (i === current) return 'half';
  return i < current ? 'fill' : 'hollow';
}

/** «Step {n} of {total}» filled in. */
export const stepOfText = (p: { stepOf: string; current: number; total: number }): string =>
  p.stepOf.replace('{n}', String(p.current + 1)).replace('{total}', String(p.total));
