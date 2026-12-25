import { defineRoute } from '@ab/core';
import { crmAnswerSettingsSaveSchema, crmAnswerSettingsSchema } from './answer-settings.schemas';
import {
  crmAnswerDraftBodySchema,
  crmAnswerIdParamsSchema,
  crmAnswerReplySchema,
  crmAnswerStateBodySchema,
  crmAnswerTryBodySchema,
  crmAnswerUseQuerySchema,
  crmAnswerUseSchema,
} from './answers.schemas';
import {
  crmKnowledgeAddSchema,
  crmKnowledgeDeleteQuerySchema,
  crmKnowledgeEditSchema,
  crmKnowledgeItemSchema,
  crmKnowledgeListSchema,
} from './knowledge.schemas';

// docs/77 §8: every route sits behind the «ai» section (404 while crm_ai_enabled is off).
const tags = ['inbox'] as const;
const manager = { permissions: ['ai.manage'], tags } as const;
const ONE = '/crm/answers/knowledge/:id';
const params = crmAnswerIdParamsSchema;

/** The inbox's own: a person asks for a draft and later says what became of it. */
export const crmAnswerInboxRoutes = {
  /** 200; 409 answers_not_for_this_chat (nothing leaves the server), 409/503 for the provider. */
  draft: defineRoute({
    method: 'POST',
    path: '/crm/answers/draft',
    body: crmAnswerDraftBodySchema,
    response: crmAnswerReplySchema,
    permissions: ['inbox.ai_suggest'],
    tags,
  }),
  /** 204; only the person who asked (403 answers_not_yours). */
  state: defineRoute({
    method: 'PATCH',
    path: '/crm/answers/:id',
    params,
    body: crmAnswerStateBodySchema,
    response: 'empty',
    permissions: ['inbox.ai_suggest'],
    tags,
  }),
};

/** The answers page (ai.manage): settings, the knowledge texts, a trial and the month's use. */
export const crmAnswerManageRoutes = {
  settings: defineRoute({
    method: 'GET',
    path: '/crm/answers/settings',
    response: crmAnswerSettingsSchema,
    ...manager,
  }),
  saveSettings: defineRoute({
    method: 'PUT',
    path: '/crm/answers/settings',
    body: crmAnswerSettingsSaveSchema,
    response: crmAnswerSettingsSchema,
    ...manager,
  }),
  knowledge: defineRoute({
    method: 'GET',
    path: '/crm/answers/knowledge',
    response: crmKnowledgeListSchema,
    ...manager,
  }),
  addKnowledge: defineRoute({
    method: 'POST',
    path: '/crm/answers/knowledge',
    body: crmKnowledgeAddSchema,
    response: crmKnowledgeItemSchema,
    ...manager,
  }),
  /** 200; 409 knowledge_version_conflict when someone saved it since `version`. */
  editKnowledge: defineRoute({
    method: 'PATCH',
    path: ONE,
    params,
    body: crmKnowledgeEditSchema,
    response: crmKnowledgeItemSchema,
    ...manager,
  }),
  removeKnowledge: defineRoute({
    method: 'DELETE',
    path: ONE,
    params,
    query: crmKnowledgeDeleteQuerySchema,
    response: 'empty',
    ...manager,
  }),
  try: defineRoute({
    method: 'POST',
    path: '/crm/answers/try',
    body: crmAnswerTryBodySchema,
    response: crmAnswerReplySchema,
    ...manager,
  }),
  use: defineRoute({
    method: 'GET',
    path: '/crm/answers/use',
    query: crmAnswerUseQuerySchema,
    response: crmAnswerUseSchema,
    ...manager,
  }),
};
