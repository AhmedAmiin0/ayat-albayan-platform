import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { z } from 'zod';
import { parseOrThrow } from '@/common/http/http';

const requestSchema = z.object({ headers: z.record(z.string(), z.unknown()) });

/** The request's headers parsed by `schema` (docs/36 Z-1): 400 validation_failed otherwise. */
export function headersOf<S extends z.ZodType<object>>(
  schema: S,
  ctx: ExecutionContext,
): z.output<S> {
  const { headers } = requestSchema.parse(ctx.switchToHttp().getRequest());
  return parseOrThrow(schema, headers);
}

/**
 * `@ZodHeaders(schema) headers` replaces `@Headers()` + check. Nest's @Headers takes no pipe, so
 * this reads the request itself.
 */
export function ZodHeaders(schema: z.ZodType<object>): ParameterDecorator {
  return createParamDecorator((_data: unknown, ctx: ExecutionContext) => headersOf(schema, ctx))();
}
