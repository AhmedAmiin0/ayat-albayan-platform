import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { parseOrThrow } from '@/common/http/http';
import { afterOtherParams, rememberSchema } from './zod-schemas';
import type { QueryParse } from './zod-inputs.types';

export class ZodPipe<S extends z.ZodType> implements PipeTransform<unknown, Promise<z.output<S>>> {
  private readonly parse: QueryParse<z.output<S>>;

  constructor(schema: S, parse?: QueryParse<z.output<S>>) {
    rememberSchema(this, schema);
    this.parse = parse ?? ((value) => parseOrThrow(schema, value));
  }

  async transform(value: unknown): Promise<z.output<S>> {
    await afterOtherParams();
    return this.parse(value);
  }
}
