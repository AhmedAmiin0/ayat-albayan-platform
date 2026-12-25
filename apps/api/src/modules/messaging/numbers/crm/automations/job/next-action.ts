import { endCheck } from './end-check';
import type { ActionInput, NextAction } from './next-action.types';
import { stepPlan } from './step-plan';

/**
 * The one decision of a pass for a claimed run (docs/77-crm-automations-plan rules 8-10): end it
 * when the person, a staff member, a stop or a switch says so; else plan its next step.
 */
export function nextAction(input: ActionInput): NextAction {
  const reason = endCheck(input);
  if (reason === 'actor_gone') return { kind: 'halt', reason };
  return reason === null ? stepPlan(input) : { kind: 'end', reason };
}
