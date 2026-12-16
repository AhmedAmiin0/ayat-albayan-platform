import { describe, expect, it } from 'vitest';
import { chatLink, inboxBase, showsPhone } from './mode';

const REF = `t_${'b'.repeat(43)}`;

describe('chatLink: where a chat opens (docs/71 Part 2)', () => {
  it('a teacher chat opens at /teacher/chats/<ref>, the ref out of the search', () => {
    expect(chatLink('teacher', { page: 1, q: 'سهيلة', phone: REF })).toEqual({
      to: '/teacher/chats/$ref',
      params: { ref: REF },
      search: { page: 1, q: 'سهيلة' },
    });
  });

  it('a teacher with no chat open stays on the list', () => {
    expect(chatLink('teacher', { page: 2 })).toEqual({ to: '/teacher/inbox', search: { page: 2 } });
  });

  it.each(['admin', 'sales'] as const)('%s keeps the phone in the inbox search', (mode) => {
    const search = { page: 1, phone: '+966501234567' };
    expect(chatLink(mode, search)).toEqual({ to: inboxBase(mode), search });
  });

  it('only a teacher never sees the number', () => {
    expect(showsPhone('teacher')).toBe(false);
    expect(showsPhone('sales')).toBe(true);
  });
});
