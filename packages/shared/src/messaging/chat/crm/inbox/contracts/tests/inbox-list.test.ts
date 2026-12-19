import { describe, expect, it } from 'vitest';
import { crmInboxListQuerySchema, crmInboxPageSchema } from '../inbox-list.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-18T07:05:00.000+00:00';

const row = {
  conversation_id: ID,
  thread: '+966598917071',
  channel: 'whatsapp',
  status: 'pending',
  assignee: { id: ID, name: 'هند' },
  snoozed_until: null,
  last_message_at: AT,
  my_unread: 2,
  display_name: 'أم سارة',
  last_preview: 'السلام عليكم، هل يوجد موعد اليوم؟',
};

describe('GET /crm/inbox/conversations query', () => {
  it('needs a tab and pages 50 by default', () => {
    expect(crmInboxListQuerySchema.parse({ tab: 'mine' })).toEqual({ tab: 'mine', limit: 50 });
    expect(crmInboxListQuerySchema.safeParse({}).success).toBe(false);
  });

  it('reads the filters and a query-string limit', () => {
    const query = {
      tab: 'all',
      status: 'snoozed',
      assignee: ID,
      channel: 'instagram',
      cursor: 'abc',
      limit: '100',
      as: 'teacher',
    };
    expect(crmInboxListQuerySchema.parse(query)).toEqual({ ...query, limit: 100 });
  });

  it.each([
    ['an unknown tab', { tab: 'team' }],
    ['a limit over 100', { tab: 'mine', limit: '101' }],
    ['a zero limit', { tab: 'mine', limit: '0' }],
    ['an assignee that is not an id', { tab: 'mine', assignee: 'hind' }],
    ['previewing as the admin', { tab: 'mine', as: 'admin' }],
    ['an empty cursor', { tab: 'mine', cursor: '' }],
  ])('refuses %s', (_label, query) => {
    expect(crmInboxListQuerySchema.safeParse(query).success).toBe(false);
  });
});

describe('the list page', () => {
  it('carries rows, the next cursor and the server time', () => {
    const page = { items: [row], next_cursor: null, server_now: AT };
    expect(crmInboxPageSchema.parse(page)).toEqual(page);
  });

  it('needs the last message preview, null for a file with no caption', () => {
    const { last_preview: _gone, ...without } = row;
    expect(
      crmInboxPageSchema.safeParse({ items: [without], next_cursor: null, server_now: AT }).success,
    ).toBe(false);
    const media = { ...row, last_preview: null };
    expect(
      crmInboxPageSchema.parse({ items: [media], next_cursor: null, server_now: AT }).items[0]
        ?.last_preview,
    ).toBeNull();
  });

  it('keys a teacher row by its opaque ref and allows an unknown name', () => {
    const ref = `t_${'a'.repeat(43)}`;
    const item = { ...row, thread: ref, assignee: null, display_name: null };
    const page = crmInboxPageSchema.parse({ items: [item], next_cursor: 'x', server_now: AT });
    expect(page.items[0]?.thread).toBe(ref);
  });

  it('refuses a negative unread count and a time without an offset', () => {
    const bad = [
      { ...row, my_unread: -1 },
      { ...row, last_message_at: '2026-12-18T07:05:00' },
    ];
    for (const item of bad)
      expect(
        crmInboxPageSchema.safeParse({ items: [item], next_cursor: null, server_now: AT }).success,
      ).toBe(false);
  });
});
