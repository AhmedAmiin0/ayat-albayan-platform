import { toApiIssues } from '@ab/core';
import { z } from 'zod';
import { failureErrors } from './failure-errors';
import type { BodyRoute, IsPlaced, RouteFormErrors, SubmitArgs, SubmitPlan } from './form.types';
import { toFormErrors } from './to-form-errors';

async function sendParsed<R extends BodyRoute, V>(
  plan: SubmitPlan<R, V>,
  value: V,
  isPlaced: IsPlaced,
): Promise<RouteFormErrors | undefined> {
  const body: R['body'] = plan.route.body;
  const parsed = z.safeParse(body, plan.toBody(value));
  if (!parsed.success) return toFormErrors(toApiIssues(parsed.error.issues), isPlaced);
  try {
    await plan.send(parsed.data);
    return undefined;
  } catch (e) {
    return failureErrors(e, isPlaced, plan.codeFields);
  }
}

/** The form's own check, then the route's body schema, then the send of the parsed body. */
export function submitCheck<R extends BodyRoute, V>(
  plan: SubmitPlan<R, V>,
  args: SubmitArgs<V>,
): Promise<RouteFormErrors | undefined> {
  const isPlaced: IsPlaced = (name) => Boolean(args.formApi.fieldInfo[name]?.instance);
  const found = plan.check(args.value);
  return found.length > 0
    ? Promise.resolve(toFormErrors(found, isPlaced))
    : sendParsed(plan, args.value, isPlaced);
}
