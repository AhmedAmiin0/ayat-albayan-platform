import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { parseOrThrow } from '@/common/http/http';
import { afterOtherParams, rememberSchema } from './zod-schemas';
import type { ParamFailure } from './zod-inputs.types';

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
    rememberSchema(this, schema);
    this.parse = fail === undefined ? parseOrThrow : failingWith(fail);
  }

  async transform(value: unknown): Promise<z.output<S>> {
    await afterOtherParams();
    await afterOtherParams();
    return this.parse(this.schema, value);
  }
}
