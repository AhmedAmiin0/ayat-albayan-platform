import { describe, expect, it } from 'vitest';
import { lineOf } from '@/modules/messaging/whatsapp/sender/send-line';

// A closed chat's reopen stamped with the notifications number at enqueue leaves from it.

const chat = { line: 'chat' as const };
const KEY = 'reopen:+966500000001:2026-12-22';

describe('lineOf: a reopen moved to the notifications number', () => {
  it('a reopen row stamped notifications: from notifications, though its template is chat', () => {
    const row = {
      template_key: 'welcome_greeting',
      line: 'notifications' as const,
      dedup_key: KEY,
    };
    expect(lineOf(row, chat, true)).toBe('notifications');
  });

  it('a reopen row stamped chat or never stamped (every row before this change): chat', () => {
    expect(
      lineOf({ template_key: 'welcome_greeting', line: 'chat', dedup_key: KEY }, chat, true),
    ).toBe('chat');
    expect(
      lineOf({ template_key: 'welcome_greeting', line: null, dedup_key: KEY }, chat, true),
    ).toBe('chat');
  });

  it('any other template stamped notifications keeps its registry line', () => {
    const row = {
      template_key: 'welcome_greeting',
      line: 'notifications' as const,
      dedup_key: 'x:1',
    };
    expect(lineOf(row, chat, true)).toBe('chat');
  });
});
