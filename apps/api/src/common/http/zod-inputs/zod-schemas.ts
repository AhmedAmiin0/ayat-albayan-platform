import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

/**
 * Before z1b the parse ran inside the handler, after every other param's pipe (ParseUUIDPipe…), so
 * a bad `:id` won over a bad body. Nest resolves params with Promise.all; waiting one event-loop
 * turn keeps that order whatever the compile target does to async timing.
 */
const SCHEMAS = new WeakMap<object, z.ZodType>();

export const afterOtherParams = (): Promise<void> =>
  new Promise((resolve) => setImmediate(resolve));

export function rememberSchema(pipe: object, schema: z.ZodType): void {
  SCHEMAS.set(pipe, schema);
}

/** The schema a zod input pipe parses with (the contract snapshot); undefined for other pipes. */
export function declaredSchema(pipe: PipeTransform): z.ZodType | undefined {
  return SCHEMAS.get(pipe);
}
