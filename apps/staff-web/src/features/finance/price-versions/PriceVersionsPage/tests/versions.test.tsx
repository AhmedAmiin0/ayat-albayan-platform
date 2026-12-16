import { formatAmount } from '@ab/money';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { formatDate } from '@/features/sales/leads';
import { PriceVersionsPage } from '@/features/finance/price-versions';
import { V1, V2 } from '@/features/finance/price-versions/price-versions-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.priceVersions;
const n = (text: string, v: number) => text.replace('{n}', String(v));

function open() {
  mockApi.answer('GET', '/price-lists', { versions: [V2, V1] });
  renderWithClient(<PriceVersionsPage />);
}

const row = (name: string) => screen.getByRole('row', { name: new RegExp(name) });

describe('PriceVersionsPage: every published version, newest first (docs/71 Part 4)', () => {
  afterEach(() => mockApi.reset());

  it('lists the versions newest first; only the newest is «الحالية»', async () => {
    open();
    const list = await screen.findByRole('list', { name: w.listTitle });
    const items = within(list).getAllByRole('listitem');
    expect(items.map((li) => within(li).getByRole('heading').textContent)).toEqual([
      n(w.version, 2),
      n(w.version, 1),
    ]);
    expect(within(list).getAllByText(w.current)).toHaveLength(1);
    expect(within(items[0] ?? list).getByText(w.current)).toBeTruthy();
  });

  it('shows each publish date in the viewer zone and the note, or «بلا ملاحظة»', async () => {
    open();
    const list = await screen.findByRole('list', { name: w.listTitle });
    const date = w.publishedAt.replace('{date}', formatDate(V2.published_at));
    expect(within(list).getByText(date)).toBeTruthy();
    expect(within(list).getByText(V2.note ?? '')).toBeTruthy();
    expect(within(list).getByText(w.noNote)).toBeTruthy();
  });

  it('opens on the current version prices; another version shows its own', async () => {
    open();
    await screen.findByRole('table', { name: n(w.tableTitle, 2) });
    expect(row(t.pricing.packages.standard.name).textContent).toContain(formatAmount(190));
    fireEvent.click(screen.getByRole('button', { name: n(w.show, 1) }));
    expect(await screen.findByRole('table', { name: n(w.tableTitle, 1) })).toBeTruthy();
    expect(row(t.pricing.packages.standard.name).textContent).toContain(formatAmount(180));
  });

  it('only weekly has a 90-minute price', async () => {
    open();
    await screen.findByRole('table', { name: n(w.tableTitle, 2) });
    expect(row(t.pricing.packages.weekly.name).textContent).toContain(formatAmount(155));
    expect(row(t.pricing.packages.starter.name).textContent).toContain(w.noPrice);
  });

  it('a published version has no edit or delete', async () => {
    open();
    await screen.findByRole('table', { name: n(w.tableTitle, 2) });
    expect(screen.queryByRole('button', { name: t.common.edit })).toBeNull();
    expect(screen.queryByRole('button', { name: t.common.delete })).toBeNull();
    expect(screen.getByText(w.readOnly)).toBeTruthy();
  });

  it('no version yet: says so and offers no draft to copy', async () => {
    mockApi.answer('GET', '/price-lists', { versions: [] });
    renderWithClient(<PriceVersionsPage />);
    expect(await screen.findByText(w.empty)).toBeTruthy();
    expect(screen.queryByRole('button', { name: w.newVersion })).toBeNull();
  });
});
