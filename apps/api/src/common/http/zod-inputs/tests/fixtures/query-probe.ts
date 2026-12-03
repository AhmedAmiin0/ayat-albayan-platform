import { Controller, Get } from '@nestjs/common';
import { z } from 'zod';
import { badRequest } from '@/common/http/errors';
import { ZodQuery } from '@/common/http/zod-inputs/zod-inputs';

export const month = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) });

export function monthOrInvalid(value: unknown): z.output<typeof month> {
  const parsed = month.safeParse(value);
  if (!parsed.success) throw badRequest('invalid_month');
  return parsed.data;
}

@Controller('probe')
export class QueryProbeController {
  @Get('plain')
  plain(@ZodQuery(month) query: z.output<typeof month>) {
    return query;
  }

  @Get('own')
  own(@ZodQuery(month, monthOrInvalid) query: z.output<typeof month>) {
    return query;
  }
}
