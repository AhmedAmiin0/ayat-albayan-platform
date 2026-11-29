import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog/CreateSubscriptionDialog';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';

const apiSend = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiSend,
}));
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { to: string; search: Record<string, string>; children: ReactNode }) => (
    <span data-href={`${p.to}?${new URLSearchParams(p.search).toString()}`}>{p.children}</span>
  ),
}));

const OPEN_ID = '5b000000-0000-4000-8000-0000000000d1';
const posts = () => apiSend.mock.calls.filter((c) => c[1] === '/subscriptions');

function open(answer: () => Promise<unknown>) {
  apiSend.mockImplementation(async (_m: string, path: string) =>
    path === '/subscriptions/quote' ? WEEKLY.price_source : answer(),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CreateSubscriptionDialog
        student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>,
  );
  return within(screen.getByRole('dialog', { name: t.subscriptions.new }));
}

describe('CreateSubscriptionDialog: one save per form, the open package named', () => {
  it('the save button is disabled while saving: a second tap posts nothing', async () => {
    const dialog = open(() => new Promise(() => undefined));
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    await vi.waitFor(() => expect(posts()).toHaveLength(1));
    const saving = dialog.getByRole('button', { name: t.common.saving });
    expect(saving).toHaveProperty('disabled', true);
    fireEvent.click(saving);
    expect(posts()).toHaveLength(1);
  });

  it('409 duplicate_open_package: «already open» and a link to the student’s open packages', async () => {
    const dialog = open(async () => {
      throw new ApiError(409, {
        code: 'duplicate_open_package',
        message: 'duplicate_open_package',
        id: OPEN_ID,
      });
    });
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    expect((await dialog.findByRole('alert')).textContent).toContain(t.openPackage.duplicate);
    const link = dialog.getByText(t.openPackage.open);
    const href = new URLSearchParams({ status: 'unpaid', f_student: 'سهيلة' }).toString();
    expect(link.getAttribute('data-href')).toBe(`/admin/subscriptions?${href}`);
  });
});
