import { KeepError } from './keep.error';
import { KeepStep } from './keep.schemas';
import type { KeepStepName } from './keep.types';

/** The command line of keep: one word, nothing else. */
export function parseKeepArgs(argv: readonly string[]): KeepStepName {
  const step = KeepStep.safeParse(argv.length === 1 ? argv[0] : undefined);
  if (!step.success) throw new KeepError(`say one of: ${KeepStep.options.join(', ')}`);
  return step.data;
}
