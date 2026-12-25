import { z } from 'zod';

/** stop: write a stop; ask_staff: staff decide (logged only); no: not a stop. */
const OPT_OUT_ANSWERS = ['stop', 'ask_staff', 'no'] as const;
const optOutAnswerSchema = z.enum(OPT_OUT_ANSWERS);
export type OptOutAnswer = z.infer<typeof optOutAnswerSchema>;

/** family: a guardian (or a student's family number); other: a lead or someone unknown. */
const OPT_OUT_SENDERS = ['family', 'other'] as const;
const optOutSenderSchema = z.enum(OPT_OUT_SENDERS);

const optOutAskSchema = z.object({
  text: z.string(),
  /** The payload of a button the person tapped; null for a typed message. */
  button: z.string().nullable(),
  sender: optOutSenderSchema,
  /** The message answers one of our marketing messages (WhatsApp's reply context). */
  answersMarketing: z.boolean(),
});
export type OptOutAsk = z.infer<typeof optOutAskSchema>;
