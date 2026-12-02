import { t } from '@ab/mobile-kit';
import { emptyLine, loadState } from '@/inbox/saved-replies/lib/reply-text';

describe('emptyLine', () => {
  it('says no match while searching, on either tab', () => {
    expect(emptyLine('سلام', 'shared')).toBe(t.savedReplies.noMatch);
    expect(emptyLine('سلام', 'mine')).toBe(t.savedReplies.noMatch);
  });

  it('gives each tab its own empty line without a search', () => {
    expect(emptyLine('', 'shared')).toBe(t.savedReplies.emptyShared);
    expect(emptyLine('', 'mine')).toBe(t.savedReplies.emptyMine);
  });
});

describe('loadState', () => {
  it('puts a failure before the first load', () => {
    expect(loadState({ isError: true, isPending: true })).toBe('failed');
    expect(loadState({ isError: true, isPending: false })).toBe('failed');
  });

  it('is loading until the first answer, then ready', () => {
    expect(loadState({ isError: false, isPending: true })).toBe('loading');
    expect(loadState({ isError: false, isPending: false })).toBe('ready');
  });
});
