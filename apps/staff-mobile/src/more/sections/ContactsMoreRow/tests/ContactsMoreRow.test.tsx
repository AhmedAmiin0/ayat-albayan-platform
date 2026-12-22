import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { ContactsMoreRow } from '@/more/sections/ContactsMoreRow';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const TITLE = t.crm.contacts.common.title;

function clientWith(on: boolean) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { crm_contacts_enabled: on });
  return client;
}

test('the entry opens this tree’s list', async () => {
  await renderWithQuery(<ContactsMoreRow href="/sales/more/contacts" />, clientWith(true));
  await fireEvent.press(screen.getByRole('button', { name: TITLE }));
  expect(router.push).toHaveBeenCalledWith('/sales/more/contacts');
});
