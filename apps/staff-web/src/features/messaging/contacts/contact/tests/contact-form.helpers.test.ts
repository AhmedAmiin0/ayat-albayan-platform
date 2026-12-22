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
});
