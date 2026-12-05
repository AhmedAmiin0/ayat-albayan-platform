import type { ApiIssue, RouteBody } from '@ab/core';
import type { z } from 'zod';
import type { CallableRoute } from '../http';
import type { FormIssue } from './form.schemas';

export type BodyRoute = CallableRoute & { body: z.ZodType };

export interface RouteFormOptions<R extends BodyRoute> {
  route: R;
  defaultValues: RouteBody<R>;
  send: (body: z.output<R['body']>) => Promise<unknown>;
}

/** `form` holds every issue no mounted field shows (a root one has the name ''). */
export interface RouteFormErrors {
  form?: Record<string, FormIssue[]>;
  fields: Record<string, FormIssue[]>;
}

/** Whether a field of this name is mounted, so its issue shows under it. */
export type IsPlaced = (name: string) => boolean;

/** What the check reads of TanStack's form api. */
export interface FormApiLike {
  fieldInfo: Partial<Record<string, { instance: unknown }>>;
}

export interface SubmitArgs<V> {
  value: V;
  formApi: FormApiLike;
}

export type FormIssueWithPath = ApiIssue;

/** The options a route form hands useAppForm: one submit check, no per-change one. */
export interface FormConfig<V> {
  defaultValues: V;
  validators: {
    onSubmitAsync: (args: SubmitArgs<V>) => Promise<RouteFormErrors | undefined>;
  };
}

export type RouteFormConfig<R extends BodyRoute> = FormConfig<RouteBody<R>>;

/** The field each domain code shows under; a code with none shows on the form line. */
export type CodeFields = Readonly<Partial<Record<string, string>>>;

/** What a submit runs: the form's own check, the body its values make, then the send. */
export interface SubmitPlan<R extends BodyRoute, V> {
  route: R;
  defaultValues: V;
  send: (body: z.output<R['body']>) => Promise<unknown>;
  check: (value: V) => readonly FormIssueWithPath[];
  codeFields?: CodeFields;
  /** null when the values make no body; the body parse then refuses it on the form line. */
  toBody: (value: V) => RouteBody<R> | null;
}

/**
 * A route form whose values hold more than the body (a confirmation) or whose rules the body
 * schema cannot state: `check` runs first, then the body schema, then the send.
 */
export interface CheckedFormOptions<R extends BodyRoute, V extends RouteBody<R>> extends Omit<
  SubmitPlan<R, V>,
  'toBody'
> {
  /** The body the values make, when a value is held apart from its body form ('' for none). */
  toBody?: (value: V) => RouteBody<R>;
}

/** A route form whose values are not the body's fields (a date and a time for one instant). */
export interface MappedFormOptions<R extends BodyRoute, V> extends Omit<SubmitPlan<R, V>, 'check'> {
  check?: SubmitPlan<R, V>['check'];
}

/** A form's own texts by issue message (domain codes, `account.errors.*`); a miss reads common. */
export type FormMessages = Readonly<Partial<Record<string, string>>>;

/** The text of a list of issues, or none. */
export type IssuesText = (issues: readonly unknown[]) => string | undefined;
