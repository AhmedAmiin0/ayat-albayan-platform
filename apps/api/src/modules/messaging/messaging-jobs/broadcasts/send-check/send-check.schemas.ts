import { broadcastStateSchema, peopleStateSchema, stopReasonSchema } from '@ab/shared';
import { z } from 'zod';

/** crm_broadcast_send_check's answer (migration 20270102000150); a missing row is found false. */
export const sendCheckSchema = z.object({
  found: z.boolean(),
  state: broadcastStateSchema.catch('cancelled').default('cancelled'),
  test: z.boolean().default(false),
  person_state: peopleStateSchema.nullable().catch(null).default(null),
  person_reason: stopReasonSchema.nullable().catch(null).default(null),
  live: z.boolean().default(false),
  family_without_tick: z.boolean().default(false),
  wrote_after_start: z.boolean().default(false),
  addresses: z.array(z.string()).default([]),
  zone: z.string().default('Asia/Riyadh'),
});
export type SendCheck = z.infer<typeof sendCheckSchema>;
