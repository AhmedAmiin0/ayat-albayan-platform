import { describe, expect, it } from 'vitest';
import {
  handleChanges,
  handlesOf,
  handleValues,
} from '@/features/messaging/contacts/contact/contact-form.helpers';

describe('contact form handles', () => {
  it('leaves blank handles out', () => {
    expect(handlesOf({ instagram: ' salma ', messenger: '' })).toEqual([
      { channel: 'instagram', handle: 'salma' },
    ]);
  });

  it('starts from one stored handle per channel', () => {
    expect(handleValues([{ channel: 'messenger', handle: 'page.x' }])).toEqual({
      instagram: '',
      messenger: 'page.x',
    });
  });

  it('adds the new, drops the changed or cleared, keeps the same (any case or «@»)', () => {
    const stored = [
      { channel: 'instagram' as const, handle: 'salma' },
      { channel: 'messenger' as const, handle: 'old.page' },
    ];
    expect(handleChanges(stored, { instagram: '@Salma', messenger: 'new.page' })).toEqual({
      add_handles: [{ channel: 'messenger', handle: 'new.page' }],
      remove_handles: [{ channel: 'messenger', handle: 'old.page' }],
    });
    expect(handleChanges(stored, { instagram: '', messenger: 'old.page' })).toEqual({
      add_handles: [],
      remove_handles: [{ channel: 'instagram', handle: 'salma' }],
    });
  });

  it('keeps a second handle on the same channel: a name-only save removes nothing', () => {
    const stored = [
      { channel: 'instagram' as const, handle: 'first.one' },
      { channel: 'instagram' as const, handle: 'second.one' },
    ];
    expect(handleChanges(stored, { instagram: 'first.one', messenger: '' })).toEqual({
      add_handles: [],
      remove_handles: [],
    });
  });

  it('removes only the shown handle of a channel when its text is changed or cleared', () => {
    const stored = [
      { channel: 'instagram' as const, handle: 'first.one' },
      { channel: 'instagram' as const, handle: 'second.one' },
    ];
    expect(handleChanges(stored, { instagram: '', messenger: '' }).remove_handles).toEqual([
      { channel: 'instagram', handle: 'first.one' },
    ]);
    expect(handleChanges(stored, { instagram: 'third.one', messenger: '' })).toEqual({
      add_handles: [{ channel: 'instagram', handle: 'third.one' }],
      remove_handles: [{ channel: 'instagram', handle: 'first.one' }],
    });
  });
});
