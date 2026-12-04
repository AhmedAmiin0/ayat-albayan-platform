import { Body, Param, Query } from '@nestjs/common';
import { z } from 'zod';
import { SentOnlyPipe } from './sent-only.pipe';
import { ZodParamPipe } from './zod-param.pipe';
import { ZodPipe } from './zod.pipe';
import type { ParamFailure, QueryParse } from './zod-inputs.types';

// docs/36 Z-1: a Nest input is parsed by its zod schema before the handler runs (400 = the one
// `validation_failed` envelope). Built on @Body/@Query/@Param + a pipe, so Swagger and pipe order
// stay.

interface ZodBodyOptions {
  /** Keep only the keys the client sent (see `sentOnly`). */
  sentOnly?: boolean;
  /** A request with no JSON body (or `null`) is parsed as `{}` (was `body ?? {}`). */
  orEmpty?: boolean;
}

const emptyAsObject = (value: unknown): unknown => value ?? {};

/** `@ZodBody(schema) body: z.output<typeof schema>` replaces `@Body()` + parse. */
export function ZodBody(
  schema: z.ZodType<object>,
  options: ZodBodyOptions = {},
): ParameterDecorator {
  const parsed = options.orEmpty === true ? z.preprocess(emptyAsObject, schema) : schema;
  return Body(options.sentOnly === true ? new SentOnlyPipe(parsed) : new ZodPipe(parsed));
}

/**
 * `@ZodQuery(schema) query: z.output<typeof schema>` replaces `@Query()` + parse. A route with its
 * own 400 codes passes its `parse`; the schema still declares the query for the contract map.
 */
export function ZodQuery(schema: z.ZodType, parse?: QueryParse): ParameterDecorator {
  return Query(new ZodPipe(schema, parse));
}

/**
 * `@ZodParam('phone', phoneE164) phone: string` replaces `@Param('phone') raw: string` + check.
 * A failed parse is the 400 envelope, or `fail()` when the route had its own error.
 */
export function ZodParam(name: string, schema: z.ZodType, fail?: ParamFailure): ParameterDecorator {
  return Param(name, new ZodParamPipe(schema, fail));
}

/** `@ZodParams(schema) ids` replaces `@Param() raw` + check: every `:param` as one object. */
export function ZodParams(schema: z.ZodType<object>): ParameterDecorator {
  return Param(new ZodParamPipe(schema));
}
