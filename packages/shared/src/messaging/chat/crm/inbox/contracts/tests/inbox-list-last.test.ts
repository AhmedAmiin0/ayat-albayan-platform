import { describe, expect, it } from 'vitest';
import { crmInboxRowSchema } from '../inbox-list.schemas';

const ROW = {
  conversation_id: '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f',
  thread: '+966500000001',
  channel: 'whatsapp',
  status: 'open',
  assignee: null,
  snoozed_until: null,
  last_message_at: '2026-12-18T07:05:00.000+00:00',
  my_unread: 0,
  display_name: null,
  last_preview: null,
};

describe('a list row’s last message facts', () => {
  it('an older server sends none of them, and the row still reads', () => {
    expect(crmInboxRowSchema.parse(ROW)).toEqual(ROW);
  });

  it('carries the direction, the file type, the template, the note and Meta’s unsupported', () => {
    const facts = {
      last_direction: 'outbound',
      last_media_mime: 'image/jpeg',
      last_template_key: 'lesson_reminder',
      last_note: 'deleted',
      last_unsupported: false,
    };
    expect(crmInboxRowSchema.parse({ ...ROW, ...facts })).toEqual({ ...ROW, ...facts });
  });

  it('refuses an unknown note or direction', () => {
    expect(crmInboxRowSchema.safeParse({ ...ROW, last_note: 'gone' }).success).toBe(false);
    expect(crmInboxRowSchema.safeParse({ ...ROW, last_direction: 'up' }).success).toBe(false);
  });
});
