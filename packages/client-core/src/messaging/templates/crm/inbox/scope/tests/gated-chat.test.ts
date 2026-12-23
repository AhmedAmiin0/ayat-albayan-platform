import { describe, expect, it } from 'vitest';
import type { CrmChatLookup } from '../crm-inbox-scope.types';
import { gatedChatOf, looksUpChat } from '../gated-chat';

const AT = '2026-12-18T08:00:00.000Z';
const OPENED = { id: 'c0000000-0000-4000-8000-0000000000c1', serverNow: AT };
const LINKED: CrmChatLookup = { on: true, opened: null, preview: undefined, can: () => true };

describe('looksUpChat', () => {
  it('asks for a chat the list did not open, for a reader of the inbox', () => {
    expect(looksUpChat(LINKED)).toBe(true);
    expect(looksUpChat({ ...LINKED, can: (key) => key === 'inbox.read' })).toBe(true);
  });

  it.each<[string, Partial<CrmChatLookup>]>([
    ['the section is off', { on: false }],
    ['the list opened it', { opened: OPENED }],
    ['a preview is running', { preview: 'sales' }],
    ['the viewer may not read the inbox', { can: (key) => key !== 'inbox.read' }],
  ])('asks nothing when %s', (_why, patch) => {
    expect(looksUpChat({ ...LINKED, ...patch })).toBe(false);
  });
});

describe('gatedChatOf', () => {
  it('takes the conversation the list opened over the one looked up', () => {
    const found = { conversation_id: 'other', server_now: '2026-12-18T09:00:00.000Z' };
    expect(gatedChatOf(OPENED, found)).toEqual(OPENED);
  });

  it('else the one looked up, and none while it is asked or when there is none', () => {
    const found = { conversation_id: OPENED.id, server_now: AT };
    expect(gatedChatOf(null, found)).toEqual(OPENED);
    expect(gatedChatOf(null, { ...found, conversation_id: null }).id).toBeNull();
    expect(gatedChatOf(null, undefined)).toEqual({ id: null, serverNow: null });
  });
});
