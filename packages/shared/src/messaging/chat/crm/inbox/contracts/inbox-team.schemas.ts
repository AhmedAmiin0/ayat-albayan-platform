import { instant } from '@ab/core';
import { z } from 'zod';
import { crmInboxPersonSchema } from './inbox-state.schemas';

const count = () => z.number().int().nonnegative();

/** One person of the team strip: open chats, online now, and taking new chats. */
export const crmInboxTeamPersonSchema = crmInboxPersonSchema.extend({
  open_count: count(),
  online: z.boolean(),
  available: z.boolean(),
});
export type CrmInboxTeamPerson = z.infer<typeof crmInboxTeamPersonSchema>;

/** GET /crm/inbox/team: the admin's strip; the minutes since the oldest are counted on screen. */
export const crmInboxTeamSchema = z.object({
  people: z.array(crmInboxTeamPersonSchema),
  unassigned: count(),
  oldest_unanswered_at: instant.nullable(),
  server_now: instant,
});
export type CrmInboxTeam = z.infer<typeof crmInboxTeamSchema>;
