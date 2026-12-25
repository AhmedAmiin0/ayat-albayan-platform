import { z } from 'zod';

const blockSchema = z.object({
  type: z.string(),
  id: z.string().optional(),
  tool_use_id: z.string().optional(),
  is_error: z.boolean().optional(),
  input: z.object({ command: z.string().optional() }).optional().catch(undefined),
});

const agentSchema = z.object({ status: z.string(), agentId: z.string() });

/**
 * What the gate reads of a message in the run's log. Text and other tools' results have other
 * shapes: they are let through as no evidence, so a changed log ends red, never green.
 */
const messageSchema = z.object({
  subtype: z.string().optional(),
  tasks: z.array(z.unknown()).optional(),
  tool_use_result: agentSchema.optional().catch(undefined),
  message: z.object({ content: z.array(blockSchema).catch([]) }).optional(),
});

/** `issues/<pr>/comments` and `pulls/<pr>/comments`, flattened. */
const commentSchema = z.object({
  login: z.string().nullable(),
  created_at: z.iso.datetime(),
  body: z.string(),
});

export const factsSchema = z.object({
  log: z.array(messageSchema),
  issues: z.array(commentSchema),
  pulls: z.array(commentSchema),
  started: z.iso.datetime(),
  reviewer: z.string().min(1),
});

/** From the job; EXECUTION_FILE is empty when the review step skipped itself. */
export const envSchema = z.object({
  EXECUTION_FILE: z.string(),
  STARTED: z.string(),
  REVIEWER: z.string(),
});

export type Message = z.infer<typeof messageSchema>;
export type Comment = z.infer<typeof commentSchema>;
export type GateFacts = z.infer<typeof factsSchema>;
