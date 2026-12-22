import { catalogState } from '@/inbox/leads/crm/contacts/parts/CatalogList';

test.each([
  [{ isError: false, data: undefined }, 'loading'],
  [{ isError: true, data: undefined }, 'failed'],
  [{ isError: false, data: { items: [] } }, 'empty'],
  [{ isError: true, data: { items: [1] } }, 'ready'],
] as const)('%o reads as %s', (read, state) => {
  expect(catalogState(read)).toBe(state);
});
