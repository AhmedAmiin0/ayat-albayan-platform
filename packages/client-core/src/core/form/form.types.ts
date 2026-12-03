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

/** The options routeForm hands useAppForm: one submit check, no per-change one. */
export interface RouteFormConfig<R extends BodyRoute> {
  defaultValues: RouteBody<R>;
  validators: {
    onSubmitAsync: (args: SubmitArgs<RouteBody<R>>) => Promise<RouteFormErrors | undefined>;
  };
}

/** A form's own texts by issue message (domain codes, `account.errors.*`); a miss reads common. */
export type FormMessages = Readonly<Partial<Record<string, string>>>;

/** The text of a list of issues, or none. */
export type IssuesText = (issues: readonly unknown[]) => string | undefined;
