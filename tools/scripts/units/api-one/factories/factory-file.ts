import { lineOf } from '../ast.ts';
import { applyEdits } from '../../components/model/edits.ts';
import { parseFile } from '../../components/model/source.ts';
import type { FileResult, Found } from '../source/source.types.ts';
import { importEdits } from './factory-imports.ts';
import { clientParams, planFactory } from './factory-plan.ts';
import type { FactoryPlan } from './factories.types.ts';

const foundOf = (plan: FactoryPlan): Found => ({
  line: lineOf(plan.param),
  result: plan.kind === 'rewrite' ? 'rewritten' : 'left',
  reason: plan.kind === 'rewrite' ? plan.name : plan.reason,
});

/**
 * client-core factories that take `client: ApiClient` only to bind `callWith(client)` take the
 * bound call instead (docs/62 part 3 §3b), so the pair can leave the client type.
 */
export function rewriteFactories(path: string, text: string): FileResult {
  const sf = parseFile(path, text);
  const plans = clientParams(sf).map(planFactory);
  const edits = plans.flatMap((p) => (p.kind === 'rewrite' ? p.edits : []));
  const all = edits.length === 0 ? [] : [...edits, ...importEdits(sf, edits)];
  return { text: applyEdits(text, all), found: plans.map(foundOf) };
}
