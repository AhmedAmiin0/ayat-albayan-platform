import { hasAnyValue, id, instant } from '@ab/core';
import { z } from 'zod';

export const CRM_KNOWLEDGE_TITLE_MAX = 120;
export const CRM_KNOWLEDGE_BODY_MAX = 8000;

/** One of the academy's own texts, the only source of a draft. */
export const crmKnowledgeItemSchema = z.object({
  id: id(),
  title: z.string(),
  body: z.string(),
  active: z.boolean(),
  position: z.number().int(),
  version: z.number().int(),
  updated_at: instant,
});
export type CrmKnowledgeItem = z.infer<typeof crmKnowledgeItemSchema>;

export const crmKnowledgeListSchema = z.object({ items: z.array(crmKnowledgeItemSchema) });
export type CrmKnowledgeList = z.infer<typeof crmKnowledgeListSchema>;

const title = z.string().trim().min(1).max(CRM_KNOWLEDGE_TITLE_MAX);
const body = z.string().trim().min(1).max(CRM_KNOWLEDGE_BODY_MAX);

export const crmKnowledgeAddSchema = z.object({ title, body, active: z.boolean().default(true) });
export type CrmKnowledgeAdd = z.infer<typeof crmKnowledgeAddSchema>;

/** `version` is the one the person read: another person's save since then is 409. */
export const crmKnowledgeEditSchema = z
  .object({
    version: z.number().int().min(1),
    title: title.optional(),
    body: body.optional(),
    active: z.boolean().optional(),
    position: z.number().int().min(0).max(10_000).optional(),
  })
  .refine(({ version: _read, ...changes }) => hasAnyValue(changes), 'empty_update');
export type CrmKnowledgeEdit = z.infer<typeof crmKnowledgeEditSchema>;

export const crmKnowledgeDeleteQuerySchema = z.object({ version: z.coerce.number().int().min(1) });
export type CrmKnowledgeDeleteQuery = z.infer<typeof crmKnowledgeDeleteQuerySchema>;
