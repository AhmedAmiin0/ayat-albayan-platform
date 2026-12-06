import { fireEvent, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { history, HISTORY_ID } from '@/features/sales/sales/academy.fixtures';
import { renderWithQuery } from '@/features/sales/sales/academy.test-utils';
import { SalesSubscriptions } from '@/features/sales/sales/subscriptions/SalesSubscriptions';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const CONFIRMED = [
  {
    id: HISTORY_ID,
    student: { id: 's1', code: 'AB-0183', name: 'سهيلة' },
    package: '8',
    status: 'active',
    starts_on: '2026-09-01',
    lessons_total: 8,
  },
];

/** The route's `kind` and `history` as local state, like /sales/subscriptions?kind=confirmed&history=. */
function Harness({ kind = 'confirmed' as const }: { kind?: 'confirmed' | 'pending' }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <SalesSubscriptions
      kind={kind}
      onKind={() => undefined}
      history={open ?? undefined}
      onHistory={setOpen}
    />
  );
}

afterEach(() => mockApi.reset('read'));

describe('a confirmed subscription’s history («السجل»)', () => {
  it('opens from the row: every subscription of the student, lessons, status changes and payments with their amount', async () => {
    mockApi.onRead(async ({ path }) => (path.endsWith('/history') ? history() : CONFIRMED));
    renderWithQuery(<Harness />);
    fireEvent.click(
      await screen.findByRole('button', {
        name: t.sales.history.openFor.replace('{name}', 'سهيلة'),
      }),
    );
    const section = await screen.findByRole('dialog', {
      name: t.sales.history.title.replace('{name}', 'سهيلة'),
    });
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: `/sales/subscriptions/${HISTORY_ID}/history`,
    });
    expect(await within(section).findByText(t.sales.history.current)).toBeTruthy();
    expect(
      within(section)
        .getAllByRole('listitem')
        .filter((li) => li.className.includes('rounded-md')),
    ).toHaveLength(2);
    expect(within(section).getByText(/3/, { selector: 'p' }).textContent).toContain(
      t.sales.history.remaining.replace('{n}', '5'),
    );
    expect(
      within(section).getByText(
        t.sales.history.changed
          .replace('{from}', t.enums.subscriptionStatus.unpaid)
          .replace('{to}', t.enums.subscriptionStatus.active),
        { exact: false },
      ),
    ).toBeTruthy();
    expect(within(section).getByText(t.enums.paymentKind.payment, { exact: false })).toBeTruthy();
    expect(within(section).getByText('1,290').closest('li')?.textContent).toMatch(/1,290\s+ر\.س/);
    expect(section.textContent).not.toMatch(/SAR|١/);
    fireEvent.click(within(section).getByRole('button', { name: t.common.close }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('names the drawer after the row while the history still loads', async () => {
    mockApi.onRead(({ path }) =>
      path.endsWith('/history') ? new Promise(() => undefined) : Promise.resolve(CONFIRMED),
    );
    renderWithQuery(<Harness />);
    fireEvent.click(
      await screen.findByRole('button', {
        name: t.sales.history.openFor.replace('{name}', 'سهيلة'),
      }),
    );
    expect(
      await screen.findByRole('dialog', {
        name: t.sales.history.title.replace('{name}', 'سهيلة'),
      }),
    ).toBeTruthy();
  });

  it('a failed history load keeps the drawer open with a retry', async () => {
    mockApi.onRead(({ path }) =>
      path.endsWith('/history') ? Promise.reject(new Error('down')) : Promise.resolve(CONFIRMED),
    );
    renderWithQuery(<Harness />);
    fireEvent.click(
      await screen.findByRole('button', {
        name: t.sales.history.openFor.replace('{name}', 'سهيلة'),
      }),
    );
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByRole('button', { name: t.common.retry })).toBeTruthy();
  });

  it('only on «مؤكدة»: the pending list has no history button', async () => {
    mockApi.onRead(() => CONFIRMED.map((s) => ({ ...s, status: 'unpaid' })));
    renderWithQuery(<Harness kind="pending" />);
    expect(await screen.findByText('سهيلة')).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.sales.history.open })).toBeNull();
  });
});
