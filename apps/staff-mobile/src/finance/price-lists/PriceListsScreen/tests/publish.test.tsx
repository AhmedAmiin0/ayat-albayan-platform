import { PRICE_CHANGE_KEYS } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { PriceListsScreen } from '@/finance/price-lists';
import { v2, versions } from '@/finance/price-lists/testing/price-versions.fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), canDismiss: () => true } }));

const w = t.mobilePriceLists;
const v3 = { ...v2, id: '7a000000-0000-4000-8000-000000000003', version: 3, note: null };
const posts = () => mockApi.writes().filter((r) => r.path === '/price-lists');
interface Change {
  pkg: 'bulk' | 'starter';
  minutes: '30' | '60';
  from: number;
  to: number;
}
const changeLine = ({ pkg, minutes, from, to }: Change) =>
  w.changeLine
    .replace('{package}', t.pricing.packages[pkg].name)
    .replace('{minutes}', t.pricing.durations[minutes])
    .replace('{from}', String(from))
    .replace('{to}', String(to));
const publishButton = () => screen.getByRole('button', { name: w.publish });

async function openForm() {
  const client = createTestQueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await renderWithQuery(<PriceListsScreen />, client);
  await fireEvent.press(await screen.findByRole('button', { name: w.newVersion }));
  return invalidate;
}

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/price-lists', versions);
  mockApi.onWrite(async () => v3);
});

test('a new version copies the current prices; publish asks first, then sends the table', async () => {
  const invalidate = await openForm();
  expect(screen.getByText(w.newHint.replace('{n}', '2'))).toBeTruthy();
  expect(screen.getByTestId('price-bulk:60').props.value).toBe(String(v2.data.tiers[3].base[60]));
  await fireEvent.changeText(screen.getByTestId('price-bulk:60'), '٥٠٠');
  await fireEvent.changeText(screen.getByLabelText(w.note), ' زيادة ');
  await fireEvent.press(publishButton());
  expect(screen.getByText(w.confirm)).toBeTruthy();
  expect(screen.getByText(changeLine({ pkg: 'bulk', minutes: '60', from: 505, to: 500 }))).toBeTruthy();
  expect(screen.queryByText(w.bigChange)).toBeNull();
  expect(posts()).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: w.confirmPublish }));
  await waitFor(() => expect(posts()).toHaveLength(1));
  const body = posts()[0]?.body;
  const data = { ...v2.data, tiers: v2.data.tiers.map((x) => x) };
  data.tiers[3] = { ...v2.data.tiers[3], base: { ...v2.data.tiers[3].base, 60: 500 } };
  const sent = { data, note: 'زيادة', clientRequestId: expect.any(String), basedOn: v2.id };
  expect(body).toEqual(sent);
  expect(await screen.findByText(w.published.replace('{n}', '3'))).toBeTruthy();
  for (const key of PRICE_CHANGE_KEYS) expect(invalidate).toHaveBeenCalledWith({ queryKey: key });
});

test('a bad price names its field and blocks publish; nothing changed blocks it too', async () => {
  await openForm();
  expect(screen.getByText(w.unchanged)).toBeTruthy();
  expect(publishButton()).toBeDisabled();
  await fireEvent.changeText(screen.getByTestId('price-monthly:30'), '12.5');
  expect(screen.getByText(w.invalid)).toBeTruthy();
  expect(screen.getAllByText(new RegExp(w.fieldInvalid))).toHaveLength(1);
  expect(publishButton()).toBeDisabled();
  await fireEvent.changeText(screen.getByTestId('price-monthly:30'), '300');
  expect(publishButton()).toBeEnabled();
});

test('a failed publish says so and keeps the form; cancel leaves it', async () => {
  mockApi.onWrite(async () => {
    throw new ApiError(500);
  });
  await openForm();
  await fireEvent.changeText(screen.getByTestId('price-starter:30'), '95');
  await fireEvent.press(publishButton());
  await fireEvent.press(screen.getByRole('button', { name: w.confirmPublish }));
  expect(await screen.findByText(w.failed)).toBeTruthy();
  expect(screen.getByTestId('price-starter:30').props.value).toBe('95');
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(screen.queryByTestId('price-starter:30')).toBeNull();
});

test('a price moved by more than 30 % is flagged in the question', async () => {
  await openForm();
  await fireEvent.changeText(screen.getByTestId('price-starter:30'), '1000');
  await fireEvent.press(publishButton());
  expect(screen.getByText(changeLine({ pkg: 'starter', minutes: '30', from: 100, to: 1000 }))).toBeTruthy();
  expect(screen.getByText(w.bigChange)).toBeTruthy();
});

test('a newer version published meanwhile: says so and reads the versions again', async () => {
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'price_list_stale' });
  });
  const invalidate = await openForm();
  await fireEvent.changeText(screen.getByTestId('price-starter:30'), '95');
  await fireEvent.press(publishButton());
  await fireEvent.press(screen.getByRole('button', { name: w.confirmPublish }));
  expect(await screen.findByText(w.stale)).toBeTruthy();
  expect(screen.queryByText(w.failed)).toBeNull();
  for (const key of PRICE_CHANGE_KEYS) expect(invalidate).toHaveBeenCalledWith({ queryKey: key });
});
