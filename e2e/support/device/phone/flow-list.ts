import type { Step } from '../device.types';
import { tryFlow } from './maestro';

const action = (run: () => void): string[] => {
  run();
  return [];
};

const flowStep = ([name, values]: readonly [string, Record<string, string>]): string[] =>
  tryFlow(name, values) ? [] : [name];

/** Runs the steps in order and returns the flows that failed: a broken screen hides nothing. */
export const flows = (steps: readonly Step[]): string[] =>
  steps.flatMap((step) => (typeof step === 'function' ? action(step) : flowStep(step)));
