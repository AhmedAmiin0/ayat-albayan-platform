import { HttpException } from '@nestjs/common';
import { z } from 'zod';

const codedBody = z.looseObject({ code: z.string() });

/**
 * Another family's refused file names that family (`studentId` beside `code`), so the client sends
 * the admin to that family's receipt, not the first one's. Same status, the rest of the body kept.
 */
export function forFamily(e: unknown, studentId: string): unknown {
  if (!(e instanceof HttpException)) return e;
  const body = codedBody.safeParse(e.getResponse());
  return body.success ? new HttpException({ ...body.data, studentId }, e.getStatus()) : e;
}
