import { toApiIssues, type RouteBody } from '@ab/core';
import { z } from 'zod';
import { failureErrors } from './failure-errors';
import type {
  BodyRoute,
  CheckedFormOptions,
  IsPlaced,
  RouteFormErrors,
  SubmitArgs,
} from './form.types';
import { toFormErrors } from './to-form-errors';

async function sendParsed<R extends BodyRoute, V extends RouteBody<R>>(
  options: CheckedFormOptions<R, V>,
  value: V,
  isPlaced: IsPlaced,
): Promise<RouteFormErrors | undefined> {
  const body: R['body'] = options.route.body;
  const { toBody = (v: V): RouteBody<R> => v } = options;
  const parsed = z.safeParse(body, toBody(value));
  if (!parsed.success) return toFormErrors(toApiIssues(parsed.error.issues), isPlaced);
  try {
    await options.send(parsed.data);
    return undefined;
  } catch (e) {
    return failureErrors(e, isPlaced, options.codeFields);
  }
}

/** The form's own check, then the route's body schema, then the send of the parsed body. */
export function submitCheck<R extends BodyRoute, V extends RouteBody<R>>(
  options: CheckedFormOptions<R, V>,
  args: SubmitArgs<V>,
): Promise<RouteFormErrors | undefined> {
  const isPlaced: IsPlaced = (name) => Boolean(args.formApi.fieldInfo[name]?.instance);
  const found = options.check(args.value);
  return found.length > 0
    ? Promise.resolve(toFormErrors(found, isPlaced))
    : sendParsed(options, args.value, isPlaced);
}
