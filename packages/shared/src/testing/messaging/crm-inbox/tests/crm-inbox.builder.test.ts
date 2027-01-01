import { describe, expect, it } from 'vitest';
import {
  crmInboxNoteSchema,
  crmInboxRowSchema,
  crmInboxTeamPersonSchema,
} from '../../../../messaging';
import { aConversationRow, aNote, aTeamPerson } from '..';

const HIND = { id: 'a1000000-0000-4000-8000-000000000002', name: 'هند' };
const LATER = '2026-12-19T09:00:00.000Z';

describe('aConversationRow', () => {
  it('builds a valid pending, unassigned WhatsApp chat by default', () => {
    expect(crmInboxRowSchema.parse(aConversationRow().build())).toMatchObject({
      status: 'pending',
      channel: 'whatsapp',
      assignee: null,
      my_unread: 0,
    });
  });

  it('each step changes its own field only', () => {
    const row = aConversationRow()
      .assignedTo(HIND)
      .snoozedUntil(LATER)
      .onChannel('instagram')
      .unread(3)
      .named(null)
      .withThread(`t_${'a'.repeat(43)}`)
      .previewing(null)
      .build();
    expect(crmInboxRowSchema.parse(row)).toEqual({
      ...aConversationRow().build(),
      assignee: HIND,
      status: 'snoozed',
      snoozed_until: LATER,
      channel: 'instagram',
      my_unread: 3,
      display_name: null,
      thread: `t_${'a'.repeat(43)}`,
      last_preview: null,
    });
  });

  it('heldByOther is what a teacher reads of a chat a colleague holds: no name', () => {
    const row = aConversationRow().assignedTo(HIND).heldByOther().build();
    expect(crmInboxRowSchema.parse(row)).toEqual({
      ...aConversationRow().build(),
      assignee: null,
      held: true,
    });
  });

  it('a status other than snoozed clears the snooze end', () => {
    const row = aConversationRow().snoozedUntil(LATER).withStatus('closed').build();
    expect(row).toMatchObject({ status: 'closed', snoozed_until: null });
  });
});

describe('aNote', () => {
  it('builds a valid note, then changes its author, text and mentions', () => {
    expect(crmInboxNoteSchema.parse(aNote().build()).edited_at).toBeNull();
    const note = aNote().by(HIND).saying('اتصلت').mentioning([HIND.id]).edited(LATER).build();
    expect(crmInboxNoteSchema.parse(note)).toEqual({
      ...aNote().build(),
      author: HIND,
      body: 'اتصلت',
      mentions: [HIND.id],
      edited_at: LATER,
    });
  });
});

describe('aTeamPerson', () => {
  it('builds an online, available person with no chats, then changes each', () => {
    expect(crmInboxTeamPersonSchema.parse(aTeamPerson().build())).toMatchObject({
      open_count: 0,
      online: true,
      available: true,
    });
    const person = aTeamPerson().as(HIND).withOpen(4).offline().unavailable().build();
    expect(crmInboxTeamPersonSchema.parse(person)).toEqual({
      ...HIND,
      open_count: 4,
      online: false,
      available: false,
    });
  });
});

describe('aConversationRow().lastMessage', () => {
  it('sets the last message facts and nothing else', () => {
    const last = {
      last_preview: null,
      last_media_mime: 'audio/ogg',
      last_direction: 'inbound' as const,
    };
    const row = aConversationRow().lastMessage(last).build();
    expect(crmInboxRowSchema.parse(row)).toEqual({ ...aConversationRow().build(), ...last });
  });
});
