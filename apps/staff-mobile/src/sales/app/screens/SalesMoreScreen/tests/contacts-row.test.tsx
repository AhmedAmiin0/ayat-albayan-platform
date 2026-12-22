import { screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { rowsIn, rulesIn } from '@/test/inset-rules';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { SalesMoreScreen } from '@/sales/app/screens/SalesMoreScreen/SalesMoreScreen';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const TITLE = t.crm.contacts.common.title;

const clientWith = (on: boolean) => {
  const client = createTestQueryClient();
  seedPublicConfig(client, { crm_contacts_enabled: on });
  return client;
};

const renderGroup = async (on: boolean) => {
  const view = await renderWithQuery(<SalesMoreScreen can={() => true} />, clientWith(on));
  const group = screen.getByTestId('sales-more-main');
  const counts = { rules: rulesIn(group), rows: rowsIn(group) };
  const shown = within(group).queryByRole('button', { name: TITLE }) !== null;
  await view.unmount();
  return { ...counts, shown };
};

test('contacts off: the row is not rendered and leaves no divider behind', async () => {
  const on = await renderGroup(true);
  const off = await renderGroup(false);
  expect(on.shown).toBe(true);
  expect(off.shown).toBe(false);
  expect(off.rows).toBe(on.rows - 1);
  expect(off.rules).toBe(on.rules - 1);
});
