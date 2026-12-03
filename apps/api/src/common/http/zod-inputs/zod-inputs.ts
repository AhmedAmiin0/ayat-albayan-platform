import { Body, Param, Query, type PipeTransform } from '@nestjs/common';
import { z } from 'zod';
import { parseOrThrow, sentOnly } from '@/common/http/http';
import type { ParamFailure, QueryParse } from './zod-inputs.types';

// docs/36 Z-1: a Nest input is parsed by its zod schema before the handler runs (400 = the one
// `validation_failed` envelope). Built on @Body/@Query/@Param + a pipe, so Swagger and pipe order
// stay.

/**
 * Before z1b the parse ran inside the handler, after every other param's pipe (ParseUUIDPipe…), so
 * a bad `:id` won over a bad body. Nest resolves params with Promise.all; waiting one event-loop
 * turn keeps that order whatever the compile target does to async timing.
 */
const SCHEMAS = new WeakMap<object, z.ZodType>();

const afterOtherParams = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

export class ZodPipe<S extends z.ZodType> implements PipeTransform<unknown, Promise<z.output<S>>> {
  private readonly parse: QueryParse<z.output<S>>;

  constructor(schema: S, parse?: QueryParse<z.output<S>>) {
    SCHEMAS.set(this, schema);
    this.parse = parse ?? ((value) => parseOrThrow(schema, value));
  }

  async transform(value: unknown): Promise<z.output<S>> {
    await afterOtherParams();
    return this.parse(value);
  }
}

/** PATCH bodies: shared `*UpdateSchema` defaults would reset fields the client never sent. */
class SentOnlyPipe<S extends z.ZodType<object>> implements PipeTransform<
  unknown,
  Promise<Partial<z.output<S>>>
> {
  constructor(private readonly schema: S) {
    SCHEMAS.set(this, schema);
  }

  async transform(value: unknown): Promise<Partial<z.output<S>>> {
    await afterOtherParams();
    return sentOnly(parseOrThrow(this.schema, value), value);
  }
}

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

const failingWith =
  (fail: ParamFailure) =>
  <S extends z.ZodType>(schema: S, value: unknown): z.output<S> => {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    throw fail();
  };

/**
 * Before z2a a `:param` was checked inside the handler, after every pipe, ZodBody/ZodQuery
 * included: two turns keep a bad body (or a bad ParseUUIDPipe id) winning over a bad param.
 * Two ZodParams of one handler: the LAST parameter fails first (Nest resolves it first).
 */
export class ZodParamPipe<S extends z.ZodType> implements PipeTransform<
  unknown,
  Promise<z.output<S>>
> {
  private readonly parse: typeof parseOrThrow;

  constructor(
    private readonly schema: S,
    fail?: ParamFailure,
  ) {
    SCHEMAS.set(this, schema);
    this.parse = fail === undefined ? parseOrThrow : failingWith(fail);
  }

  async transform(value: unknown): Promise<z.output<S>> {
    await afterOtherParams();
    await afterOtherParams();
    return this.parse(this.schema, value);
  }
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

/** The schema a zod input pipe parses with (the contract snapshot); undefined for other pipes. */
export function declaredSchema(pipe: PipeTransform): z.ZodType | undefined {
  return SCHEMAS.get(pipe);
}
