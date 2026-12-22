import type { Permission } from '@ab/catalog';
import { withPublicDefaults } from '@ab/settings';
import { contactsRowShown } from '@/more/sections/ContactsMoreRow';

const holds = (keys: Permission[]) => (p: Permission) => keys.includes(p);

test.each([
  [false, ['contacts.read'], false],
  [true, [], false],
  [true, ['contacts.read'], true],
] as const)('switch %s with %j: shown %s', (on, keys, shown) => {
  const config = { ...withPublicDefaults(undefined), crm_contacts_enabled: on };
  expect(contactsRowShown(config, holds([...keys]))).toBe(shown);
});
