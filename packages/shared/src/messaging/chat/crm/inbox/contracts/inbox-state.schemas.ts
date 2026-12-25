import { conversationStatusSchema } from '@ab/catalog';
import { id, instant } from '@ab/core';
import { z } from 'zod';

/** A staff member as the inbox names them. */
export const crmInboxPersonSchema = z.object({ id: id(), name: z.string() });
export type CrmInboxPerson = z.infer<typeof crmInboxPersonSchema>;

export const crmInboxConversationParamsSchema = z.object({ id: id() });

/** Preview as (inbox.preview_as, reads only): the list as that role sees it; writes nothing. */
export const CRM_INBOX_PREVIEW_ROLES = ['sales', 'teacher'] as const;
export const crmInboxPreviewRoleSchema = z.enum(CRM_INBOX_PREVIEW_ROLES);
export type CrmInboxPreviewRole = z.infer<typeof crmInboxPreviewRoleSchema>;
export const crmInboxPreviewQuerySchema = z.object({ as: crmInboxPreviewRoleSchema.optional() });

/**
 * GET /crm/inbox/conversations/:id and every write's answer. The assignee owns the chat; the
 * lead owner (who earns the commission) is shown apart and never changed by the inbox.
 */
export const crmInboxStateSchema = z.object({
  conversation_id: id(),
  status: conversationStatusSchema,
  assignee: crmInboxPersonSchema.nullable(),
  /** Teachers only: a colleague holds the chat, so `assignee` null does not mean «nobody». */
  held: z.boolean().optional(),
  snoozed_until: instant.nullable(),
  viewers: z.array(crmInboxPersonSchema),
  lead_owner: crmInboxPersonSchema.nullable(),
});
export type CrmInboxState = z.infer<typeof crmInboxStateSchema>;

/**
 * GET /threads/:phone/conversation: null when the chat has no conversation yet, and the same null
 * when the viewer may not see it, so the answer reveals nothing.
 */
export const crmInboxConversationSchema = z.object({
  conversation_id: id().nullable(),
  server_now: instant,
});
export type CrmInboxConversation = z.infer<typeof crmInboxConversationSchema>;

/** POST …/:id/assign: null hands the chat back to the unassigned. */
export const crmInboxAssignSchema = z.object({ profile_id: id().nullable() });
export type CrmInboxAssign = z.infer<typeof crmInboxAssignSchema>;

/** POST …/:id/status: a snooze's end is checked against the server's «now». */
export const crmInboxStatusChangeSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('close') }),
  z.object({ action: z.literal('reopen') }),
  z.object({ action: z.literal('snooze'), until: instant }),
]);
export type CrmInboxStatusChange = z.infer<typeof crmInboxStatusChangeSchema>;

/** PUT /crm/inbox/availability, body and answer: whether auto-assign may give me new chats. */
export const crmInboxAvailabilitySchema = z.object({ available: z.boolean() });
export type CrmInboxAvailability = z.infer<typeof crmInboxAvailabilitySchema>;

/** The writes' 409s, shown in words by the screens. */
export const CRM_INBOX_ERRORS = ['conversation_already_assigned', 'status_change_refused'] as const;
export const crmInboxErrorSchema = z.enum(CRM_INBOX_ERRORS);
export type CrmInboxError = z.infer<typeof crmInboxErrorSchema>;
