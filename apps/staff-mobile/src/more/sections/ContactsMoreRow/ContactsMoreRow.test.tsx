import type { Permission } from '@ab/catalog';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { ContactsMoreRow } from '@/more/sections/ContactsMoreRow';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const holds = (keys: Permission[]) => (p: Permission) => keys.includes(p);
const TITLE = t.crm.contacts.common.title;

function clientWith(on: boolean) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { crm_contacts_enabled: on });
  return client;
}

test('switch off: no entry, whatever the keys', async () => {
  await renderWithQuery(
    <ContactsMoreRow can={holds(['contacts.read'])} href="/more/contacts" />,
    clientWith(false),
  );
  expect(screen.queryByRole('button', { name: TITLE })).toBeNull();
});

test('switch on without contacts.read: no entry', async () => {
  await renderWithQuery(
    <ContactsMoreRow can={holds([])} href="/more/contacts" />,
    clientWith(true),
  );
  expect(screen.queryByRole('button', { name: TITLE })).toBeNull();
});

test('switch on with contacts.read: the entry opens this tree’s list', async () => {
  const row = <ContactsMoreRow can={holds(['contacts.read'])} href="/sales/more/contacts" />;
  await renderWithQuery(row, clientWith(true));
  await fireEvent.press(screen.getByRole('button', { name: TITLE }));
  expect(router.push).toHaveBeenCalledWith('/sales/more/contacts');
});
