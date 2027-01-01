import type { z } from 'zod';
import type { WorkRequest, WorkSpec } from '@/common/jobs/work/work.types';

/** Infers the payload, so `subject` and `key` are typed by it. */
export const defineWork = <P extends z.ZodObject>(spec: WorkSpec<P>): WorkSpec<P> => spec;

/** The row of one payload; throws when the spec does not know the payload. */
export function requestOf<P extends z.ZodObject>(
  spec: WorkSpec<P>,
  given: z.infer<P>,
): WorkRequest {
  const payload = spec.payload.parse(given);
  return { kind: spec.kind, subject: spec.subject(payload), key: spec.key(payload), payload };
}
