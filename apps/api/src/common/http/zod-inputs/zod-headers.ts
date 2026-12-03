import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe } from './zod-inputs';

const requestHeaders = z.object({ headers: z.unknown() });

const readHeaders = (_data: unknown, ctx: ExecutionContext): unknown =>
  requestHeaders.parse(ctx.switchToHttp().getRequest()).headers;

const rawHeaders = createParamDecorator(readHeaders);

/**
 * `@ZodHeaders(schema) headers` replaces `@Headers(name)`: Nest's own decorator takes no pipe, so
 * the request headers are read here and parsed like a body. A schema that must never answer 400
 * catches its values (`.optional().catch(undefined)`).
 */
export function ZodHeaders(schema: z.ZodType<object>): ParameterDecorator {
  return rawHeaders(undefined, new ZodPipe(schema));
}

const requestHeaderMap = z.object({ headers: z.record(z.string(), z.unknown()) });

const readHeader = (name: string, ctx: ExecutionContext): unknown =>
  requestHeaderMap.parse(ctx.switchToHttp().getRequest()).headers[name.toLowerCase()];

const oneHeader = createParamDecorator(readHeader);

/** `@ZodHeader(name, schema) value` replaces `@Headers(name)` where a handler reads one header. */
export function ZodHeader(name: string, schema: z.ZodType): ParameterDecorator {
  return oneHeader(name, new ZodPipe(schema));
}
