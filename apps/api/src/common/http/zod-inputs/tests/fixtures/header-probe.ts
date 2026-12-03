import { Controller, Get } from '@nestjs/common';
import { z } from 'zod';
import { ZodHeader } from '@/common/http/zod-inputs';

const lenient = z.string().optional().catch(undefined);
const strict = z.string().min(2);

@Controller('probe')
export class OneHeaderProbeController {
  @Get('lenient')
  lenient(@ZodHeader('X-Tag', lenient) tag: string | undefined) {
    return { tag: tag ?? null };
  }

  @Get('strict')
  strict(@ZodHeader('x-tag', strict) tag: string) {
    return { tag };
  }
}
