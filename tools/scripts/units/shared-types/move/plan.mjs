// Runs the steps of one domain's move plan in order over an in-memory tree (docs/62 part 3 §4).
import { z } from 'zod';
import { moveDeclaration } from './move.mjs';
import { replaceDeclaration } from './replace.mjs';

const text = z.string().min(1);
const stepSchema = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('move'), from: text, name: text, to: text, specifier: text }),
  z.strictObject({
    op: z.literal('replace'),
    from: text,
    name: text,
    specifier: text,
    exported: text.optional(),
  }),
]);
export const planSchema = z.array(stepSchema);

const RUN = { move: moveDeclaration, replace: replaceDeclaration };

function parsed(plan) {
  const result = planSchema.safeParse(plan);
  const issue = result.error?.issues[0];
  if (issue) throw new Error(`step ${Number(issue.path[0]) + 1}: ${issue.message}`);
  return result.data;
}

function runStep(tree, step, index) {
  try {
    return RUN[step.op](tree, step);
  } catch (error) {
    throw new Error(`step ${index + 1}: ${error.message}`, { cause: error });
  }
}

/** path → final text of every file the plan changes; `files` (path → text) is left as it is. */
export function applyPlan(files, plan) {
  const tree = new Map(files);
  const changed = new Map();
  parsed(plan).forEach((step, index) => {
    for (const [path, value] of runStep(tree, step, index)) {
      tree.set(path, value);
      changed.set(path, value);
    }
  });
  return changed;
}
