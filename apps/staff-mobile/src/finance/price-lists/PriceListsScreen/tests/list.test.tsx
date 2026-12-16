import { fireEvent, screen } from '@testing-library/react-native';
import { money, pathKey, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { PriceListsScreen } from '@/finance/price-lists';
import { publishedText, versionTitle } from '@/finance/price-lists/version-text';
import { versions } from '@/finance/price-lists/testing/price-versions.fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), canDismiss: () => true } }));

const w = t.mobilePriceLists;
const clock = { tz: 'Asia/Riyadh', locale: 'ar' } as const;

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/price-lists', versions);
});

test('versions newest first: number, the day in the viewer’s zone, the note, «الحالية» on the first', async () => {
  await renderWithQuery(<PriceListsScreen />);
  const newest = await screen.findByRole('button', { name: new RegExp(versionTitle(2)) });
  expect(newest).toBeTruthy();
  expect(screen.getByText(new RegExp(publishedText('2026-12-16T22:30:00Z', clock)))).toBeTruthy();
  expect(screen.getByText(/أسعار العام الجديد/)).toBeTruthy();
  expect(screen.getAllByText(w.current)).toHaveLength(1);
  expect(screen.getByRole('button', { name: new RegExp(versionTitle(1)) })).toBeTruthy();
});

test('tapping a version shows its SAR prices; tapping it again hides them', async () => {
  await renderWithQuery(<PriceListsScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp(versionTitle(1)) }));
  expect(screen.getByRole('header', { name: w.pricesTitle.replace('{n}', '1') })).toBeTruthy();
  expect(screen.getByText(new RegExp(t.pricing.packages.bulk.name))).toBeTruthy();
  const v1Weekly = versions.versions[1]?.data.weekly.base[90] ?? 0;
  expect(screen.getByText(new RegExp(money(v1Weekly, 'SAR')))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(versionTitle(1)) }));
  expect(screen.queryByRole('header', { name: w.pricesTitle.replace('{n}', '1') })).toBeNull();
});

test('without pricing.manage the list shows but «نسخة جديدة» does not', async () => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['pricing.read'] });
  await renderWithQuery(<PriceListsScreen />, client);
  await screen.findByRole('button', { name: new RegExp(versionTitle(2)) });
  expect(screen.queryByRole('button', { name: w.newVersion })).toBeNull();
});

test('no version yet: says so, and nothing to copy', async () => {
  mockApi.answer('GET', '/price-lists', { versions: [] });
  await renderWithQuery(<PriceListsScreen />);
  expect(await screen.findByText(w.empty)).toBeTruthy();
  expect(screen.queryByRole('button', { name: w.newVersion })).toBeNull();
});

test('while the versions load: a placeholder card, no empty words', async () => {
  mockApi.answer('GET', '/price-lists', new Promise(() => undefined));
  await renderWithQuery(<PriceListsScreen />);
  expect(screen.getByTestId('skeleton-card', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByText(w.empty)).toBeNull();
});
