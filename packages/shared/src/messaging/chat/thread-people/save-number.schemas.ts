import { id } from '@ab/core';
import { z } from 'zod';

/** `created` false: the number already was a lead, whoever made it. */
export const saveNumberAnswerSchema = z.strictObject({ lead_id: id(), created: z.boolean() });
export type SaveNumberAnswer = z.infer<typeof saveNumberAnswerSchema>;

/**
 * The refusals of POST /threads/:phone/lead (404: the first; 409: the rest). not_a_customer: a job
 * applicant, unnamed because only the admin may see that list.
 */
export const SAVE_NUMBER_ERRORS = [
  'thread_not_found',
  'own_number',
  'family_number',
  'teacher_number',
  'not_a_customer',
] as const;
export const saveNumberErrorSchema = z.enum(SAVE_NUMBER_ERRORS);
export type SaveNumberError = z.infer<typeof saveNumberErrorSchema>;
