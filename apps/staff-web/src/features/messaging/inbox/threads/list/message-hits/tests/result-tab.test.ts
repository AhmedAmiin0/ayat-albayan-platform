import { describe, expect, it } from 'vitest';
import { parseInboxSearch } from '@/features/messaging/inbox/shared/search';
import { resultTab } from '@/features/messaging/inbox/threads/list/message-hits/result-tab';

describe('resultTab (docs/66 UX-R2-53)', () => {
  it('no tabs while the box cannot search message text', () => {
    expect(resultTab({}, true)).toBeUndefined();
    expect(resultTab({ q: 'اب', tab: 'messages' }, true)).toBeUndefined();
  });

  it('chats first when some match, the message hits first when none do', () => {
    expect(resultTab({ q: 'اسلام' }, true)).toBe('chats');
    expect(resultTab({ q: 'اسلام' }, false)).toBe('messages');
  });

  it('a picked tab holds either way', () => {
    expect(resultTab({ q: 'اسلام', tab: 'messages' }, true)).toBe('messages');
    expect(resultTab({ q: 'اسلام', tab: 'chats' }, false)).toBe('chats');
  });
});

describe('parseInboxSearch `tab`', () => {
  it('keeps a known tab', () => {
    expect(parseInboxSearch({ q: 'اسلام', tab: 'messages' }).tab).toBe('messages');
  });

  it('drops an unknown or missing tab', () => {
    expect(parseInboxSearch({ tab: 'calls' })).not.toHaveProperty('tab');
    expect(parseInboxSearch({})).not.toHaveProperty('tab');
  });
});
