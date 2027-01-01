import { describe, expect, it } from 'vitest';
import {
  CRM_INBOX_ERRORS,
  crmInboxAssignSchema,
  crmInboxAvailabilitySchema,
  crmInboxConversationSchema,
  crmInboxStateSchema,
  crmInboxStatusChangeSchema,
} from '../inbox-state.schemas';
import { crmInboxTeamSchema } from '../inbox-team.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-18T07:05:00.000Z';
const HIND = { id: ID, name: 'هند' };

describe('the conversation state', () => {
  it('names the assignee, the viewers and the lead owner apart', () => {
    const state = {
      conversation_id: ID,
      status: 'snoozed',
      assignee: HIND,
      snoozed_until: AT,
      viewers: [HIND],
      lead_owner: null,
    };
    expect(crmInboxStateSchema.parse(state)).toEqual(state);
    expect(crmInboxStateSchema.safeParse({ ...state, status: 'archived' }).success).toBe(false);
  });

  it('a chat looked up by its thread key names its conversation, or none', () => {
    for (const conversation_id of [ID, null]) {
      const found = { conversation_id, server_now: AT };
      expect(crmInboxConversationSchema.parse(found)).toEqual(found);
    }
    expect(crmInboxConversationSchema.safeParse({ server_now: AT }).success).toBe(false);
  });

  it('lists the refusals the screens put in words', () => {
    expect(CRM_INBOX_ERRORS).toEqual(['conversation_already_assigned', 'status_change_refused']);
  });
});

describe('the writes', () => {
  it('assigns to a person or to nobody', () => {
    expect(crmInboxAssignSchema.parse({ profile_id: ID })).toEqual({ profile_id: ID });
    expect(crmInboxAssignSchema.parse({ profile_id: null })).toEqual({ profile_id: null });
    expect(crmInboxAssignSchema.safeParse({}).success).toBe(false);
  });

  it('changes the status by action; a snooze needs its end', () => {
    expect(crmInboxStatusChangeSchema.parse({ action: 'close' })).toEqual({ action: 'close' });
    expect(crmInboxStatusChangeSchema.parse({ action: 'reopen' })).toEqual({ action: 'reopen' });
    const snooze = { action: 'snooze', until: AT };
    expect(crmInboxStatusChangeSchema.parse(snooze)).toEqual(snooze);
    expect(crmInboxStatusChangeSchema.safeParse({ action: 'snooze' }).success).toBe(false);
    expect(crmInboxStatusChangeSchema.safeParse({ action: 'wake' }).success).toBe(false);
  });

  it('saves availability as a boolean only', () => {
    expect(crmInboxAvailabilitySchema.parse({ available: false })).toEqual({ available: false });
    expect(crmInboxAvailabilitySchema.safeParse({ available: 'no' }).success).toBe(false);
  });
});

describe('the team strip', () => {
  it('counts each person, the unassigned and the oldest unanswered', () => {
    const team = {
      people: [{ ...HIND, open_count: 3, online: true, available: false }],
      unassigned: 4,
      oldest_unanswered_at: null,
      server_now: AT,
    };
    expect(crmInboxTeamSchema.parse(team)).toEqual(team);
    expect(crmInboxTeamSchema.safeParse({ ...team, unassigned: -1 }).success).toBe(false);
  });
});
