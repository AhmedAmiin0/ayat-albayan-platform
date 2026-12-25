import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { crmInboxRowSchema } from '../inbox-list.schemas';
import { crmInboxStateSchema } from '../inbox-state.schemas';

// Phones and open tabs keep the schemas they were built with. These are the ones they had before
// `held` came, frozen here on purpose: never import them, never change them.
const person = z.object({ id: z.guid(), name: z.string() });
const instant = z.iso.datetime({ offset: true });
const status = z.enum(['open', 'pending', 'snoozed', 'closed']);
const thread = z.union([
  z.string().regex(/^t_[A-Za-z0-9_-]{43}$/),
  z.string().regex(/^\+[1-9]\d{6,14}$/),
]);
const installedRow = z.object({
  conversation_id: z.guid(),
  thread,
  channel: z.enum(['whatsapp', 'instagram', 'messenger']),
  status,
  assignee: person.nullable(),
  snoozed_until: instant.nullable(),
  last_message_at: instant,
  my_unread: z.number().int().nonnegative(),
  display_name: z.string().nullable(),
  last_preview: z.string().nullable(),
  last_direction: z.enum(['inbound', 'outbound']).optional(),
  last_media_mime: z.string().nullable().optional(),
  last_template_key: z.string().nullable().optional(),
  last_note: z.enum(['deleted', 'ad_welcome', 'unsupported']).nullable().optional(),
  last_unsupported: z.boolean().optional(),
});
const installedState = z.object({
  conversation_id: z.guid(),
  status,
  assignee: person.nullable(),
  snoozed_until: instant.nullable(),
  viewers: z.array(person),
  lead_owner: person.nullable(),
});

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-18T07:05:00.000Z';
const HIND = { id: ID, name: 'هند' };
const oldState = {
  conversation_id: ID,
  status: 'open',
  assignee: HIND,
  snoozed_until: null,
  viewers: [HIND],
  lead_owner: null,
};
const oldRow = {
  conversation_id: ID,
  thread: `t_${'a'.repeat(43)}`,
  channel: 'whatsapp',
  status: 'open',
  assignee: HIND,
  snoozed_until: null,
  last_message_at: AT,
  my_unread: 2,
  display_name: 'أم سارة',
  last_preview: 'متى الحلقة؟',
};
const newState = { ...oldState, assignee: null, held: true, viewers: [] };
const newRow = { ...oldRow, assignee: null, held: true };

describe('the owner of a chat, between an installed app and the server', () => {
  it('an installed app reads the new answers and skips `held`', () => {
    expect(installedState.parse(newState)).toEqual({ ...oldState, assignee: null, viewers: [] });
    expect(installedRow.parse(newRow)).toEqual({ ...oldRow, assignee: null });
  });

  it("the new app reads an older server's answers, which have no `held`", () => {
    expect(crmInboxStateSchema.parse(oldState)).toEqual(oldState);
    expect(crmInboxRowSchema.parse(oldRow)).toEqual(oldRow);
  });

  it('the new app reads `held`', () => {
    expect(crmInboxStateSchema.parse(newState)).toEqual(newState);
    expect(crmInboxRowSchema.parse(newRow)).toEqual(newRow);
  });
});
