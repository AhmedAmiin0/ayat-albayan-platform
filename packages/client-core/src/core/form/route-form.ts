import type { RouteBody } from '@ab/core';
import type {
  BodyRoute,
  CheckedFormOptions,
  FormConfig,
  MappedFormOptions,
  RouteFormConfig,
  RouteFormOptions,
  SubmitArgs,
} from './form.types';
import { submitCheck } from './submit-check';

const noIssues = () => [];

/**
 * TanStack Form options that check the value with the route's own body schema on submit, then
 * send the parsed output (trimmed like the API reads it); one check, so client and server issues
 * land in the same place (docs/67).
 */
export function routeForm<R extends BodyRoute>(options: RouteFormOptions<R>): RouteFormConfig<R> {
  return checkedRouteForm({ ...options, check: noIssues });
}

/** routeForm with the form's own check first, for values or rules the body does not hold. */
export function checkedRouteForm<R extends BodyRoute, V extends RouteBody<R>>(
  options: CheckedFormOptions<R, V>,
): FormConfig<V> {
  const plan = { toBody: (value: V): RouteBody<R> => value, ...options };
  return {
    defaultValues: options.defaultValues,
    validators: { onSubmitAsync: (args: SubmitArgs<V>) => submitCheck(plan, args) },
  };
}

/** A route form whose values make the body through `toBody`; its own check, if any, runs first. */
export function mappedRouteForm<R extends BodyRoute, V>(
  options: MappedFormOptions<R, V>,
): FormConfig<V> {
  const plan = { check: noIssues, ...options };
  return {
    defaultValues: options.defaultValues,
    validators: { onSubmitAsync: (args: SubmitArgs<V>) => submitCheck(plan, args) },
  };
}
