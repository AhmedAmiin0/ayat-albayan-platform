import { toApiIssues, type RouteBody } from '@ab/core';
import { z } from 'zod';
import { failureErrors } from './failure-errors';
import type {
  BodyRoute,
  IsPlaced,
  RouteFormConfig,
  RouteFormErrors,
  RouteFormOptions,
  SubmitArgs,
} from './form.types';
import { toFormErrors } from './to-form-errors';

async function check<R extends BodyRoute>(
  options: RouteFormOptions<R>,
  args: SubmitArgs<RouteBody<R>>,
): Promise<RouteFormErrors | undefined> {
  const isPlaced: IsPlaced = (name) => Boolean(args.formApi.fieldInfo[name]?.instance);
  const body: R['body'] = options.route.body;
  const parsed = z.safeParse(body, args.value);
  if (!parsed.success) return toFormErrors(toApiIssues(parsed.error.issues), isPlaced);
  try {
    await options.send(parsed.data);
    return undefined;
  } catch (e) {
    return failureErrors(e, isPlaced);
  }
}

/**
 * TanStack Form options that check the value with the route's own body schema on submit, then
 * send the parsed output (trimmed like the API reads it); one check, so client and server issues
 * land in the same place (docs/67).
 */
export function routeForm<R extends BodyRoute>(options: RouteFormOptions<R>): RouteFormConfig<R> {
  return {
    defaultValues: options.defaultValues,
    validators: {
      onSubmitAsync: (args: SubmitArgs<RouteBody<R>>) => check(options, args),
    },
  };
}
