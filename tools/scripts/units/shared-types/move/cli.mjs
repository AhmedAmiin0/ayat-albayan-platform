// Flags and output of the move command; the tree, the plan and the writer come in, so tests run it.
import { z } from 'zod';
import { applyPlan } from './plan.mjs';

const USAGE = 'usage: pnpm shared-types:move --plan <file.json> [--write]';
const flags = z.union([
  z.tuple([z.literal('--plan'), z.string().min(1)]),
  z.tuple([z.literal('--plan'), z.string().min(1), z.literal('--write')]),
]);

/** Exit code: 0 after listing (and with --write writing) the changed files, 2 for bad flags. */
export function runMoveCli(argv, { log, readFiles, readPlan, writeFile }) {
  const parsed = flags.safeParse(argv);
  if (!parsed.success) {
    log(USAGE);
    return 2;
  }
  const [, planFile, write] = parsed.data;
  const changed = applyPlan(readFiles(), readPlan(planFile));
  const paths = [...changed.keys()].toSorted();
  paths.forEach((path) => log(path));
  const save = () => paths.forEach((path) => writeFile(path, changed.get(path) ?? ''));
  (write ? save : () => undefined)();
  const files = `${paths.length} file${paths.length === 1 ? '' : 's'}`;
  log(`shared-types move: ${files}${write ? '' : ' (dry run)'}`);
  return 0;
}
