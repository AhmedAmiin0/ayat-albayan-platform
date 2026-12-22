import type { Permission } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { contactsNavCan } from '@/features/messaging/contacts/api';

const all = (_: Permission) => true;
const none = (_: Permission) => false;

describe('the nav with the contacts switch', () => {
  it('off: no contacts entry whatever the keys; every other entry untouched', () => {
    const can = contactsNavCan(all, false);
    expect(can('contacts.read')).toBe(false);
    expect(can('contacts.import')).toBe(false);
    expect(can('tags.manage')).toBe(false);
    expect(can('inbox.read')).toBe(true);
  });

  it('on: the keys decide', () => {
    expect(contactsNavCan(all, true)('contacts.read')).toBe(true);
    expect(contactsNavCan(none, true)('contacts.read')).toBe(false);
  });
});
