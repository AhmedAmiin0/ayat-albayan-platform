import { describe, expect, it } from 'vitest';
import { crmInboxNoteAddSchema, crmInboxNotesSchema } from '../inbox-notes.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-18T07:05:00.000Z';

describe('internal notes', () => {
  it('reads the notes of a chat', () => {
    const note = {
      id: ID,
      conversation_id: ID,
      author: { id: ID, name: 'هند' },
      body: 'اتصلت بها',
      mentions: [ID],
      created_at: AT,
      edited_at: null,
    };
    expect(crmInboxNotesSchema.parse({ items: [note] })).toEqual({ items: [note] });
  });

  it('trims the body and needs 1 to 4000 characters', () => {
    expect(crmInboxNoteAddSchema.parse({ body: '  نص  ', mentions: [] })).toEqual({
      body: 'نص',
      mentions: [],
    });
    expect(crmInboxNoteAddSchema.safeParse({ body: '   ', mentions: [] }).success).toBe(false);
    const long = 'x'.repeat(4001);
    expect(crmInboxNoteAddSchema.safeParse({ body: long, mentions: [] }).success).toBe(false);
    expect(crmInboxNoteAddSchema.safeParse({ body: 'x'.repeat(4000), mentions: [] }).success).toBe(
      true,
    );
  });

  it('mentions at most 20 people, by id', () => {
    const many = Array.from({ length: 21 }, () => ID);
    expect(crmInboxNoteAddSchema.safeParse({ body: 'x', mentions: many }).success).toBe(false);
    expect(crmInboxNoteAddSchema.safeParse({ body: 'x', mentions: ['hind'] }).success).toBe(false);
  });
});
