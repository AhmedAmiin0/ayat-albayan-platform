import { z } from 'zod';

export const stubSentSchema = z.looseObject({
  id: z.string(),
  to: z.string(),
  type: z.string(),
  template: z.string().optional(),
  body: z.unknown(),
  /** The phone-number id «Meta» was called on: which line the message left from. */
  phoneNumberId: z.string().optional(),
  /** Meta's paths or the stub's Kapso prefix (docs/19). */
  via: z.enum(['graph', 'kapso', 'crm']).optional(),
});
export type StubSent = z.infer<typeof stubSentSchema>;

/** The stub's answer to a simulated webhook: the wamid and the API's HTTP status. */
export const stubInboundAnswerSchema = z.looseObject({ id: z.string(), status: z.int() });

export const stubStatusAnswerSchema = z.looseObject({ status: z.int() });

export const stubResetSchema = z.looseObject({ reset: z.literal(true) });
