import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { parseOrThrow, sentOnly } from '@/common/http/http';
import { afterOtherParams, rememberSchema } from './zod-schemas';

/** PATCH bodies: shared `*UpdateSchema` defaults would reset fields the client never sent. */
export class SentOnlyPipe<S extends z.ZodType<object>> implements PipeTransform<
  unknown,
  Promise<Partial<z.output<S>>>
> {
  constructor(private readonly schema: S) {
    rememberSchema(this, schema);
  }

  async transform(value: unknown): Promise<Partial<z.output<S>>> {
    await afterOtherParams();
    return sentOnly(parseOrThrow(this.schema, value), value);
  }
}
