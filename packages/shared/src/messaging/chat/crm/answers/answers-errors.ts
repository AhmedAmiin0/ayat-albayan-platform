import { z } from 'zod';

/** The codes the answers routes refuse with; each has its words in crmAnswers.errors. */
export const CRM_ANSWER_ERRORS = [
  'answers_mode_off',
  'answers_auto_not_ready',
  'answers_not_for_this_chat',
  'answers_draft_running',
  'answers_key_missing',
  'answers_key_bad',
  'answers_provider_busy',
  'answers_provider_timeout',
  'answers_provider_unreachable',
  'answers_bad_answer',
  'answers_request_reused',
  'answers_not_yours',
  'answer_not_found',
  'knowledge_not_found',
  'knowledge_version_conflict',
] as const;
export const crmAnswerErrorSchema = z.enum(CRM_ANSWER_ERRORS);
export type CrmAnswerError = z.infer<typeof crmAnswerErrorSchema>;
