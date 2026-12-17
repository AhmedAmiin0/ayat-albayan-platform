import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { AssistantDetailPage } from '@/features/people/assistants/AssistantDetailPage';
import { AssistantsPage } from './AssistantsPage';
import { ASSISTANT, COMMISSION, STATEMENT, termsRowOf } from './fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const held = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: held.list, can: (p: string) => held.list.includes(p) }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const NEW = {
  id: 'a2',
  name: 'سارة',
  terms: {
    assistant_id: 'a2',
    salary: null,
    commission: { type: 'fixed' as const, value: 50, currency: 'SAR', starts_on: '2026-10-01' },
    renewal_share_percent: 50,
  },
};

const COMMISSIONS_OF_A1 = { method: 'GET', path: '/assistant-pay/commissions?assistantId=a1' };

function wrap(ui: React.ReactNode) {
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/assistant-pay/terms')) return [ASSISTANT, NEW].map(termsRowOf);
    if (path.startsWith('/assistant-pay/commissions')) return [COMMISSION];
    return [STATEMENT];
  });
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

describe('AssistantsPage (R-ASST-05)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    held.list = ['assistantpay.read', 'assistantpay.write', 'assistantpay.approve'];
  });

  it('lists each assistant with salary and commission, and links to their page', async () => {
    wrap(<AssistantsPage />);
    const link = await screen.findByRole('link', { name: 'الزهراء' });
    expect(link.getAttribute('href')).toBe('/admin/assistants/a1');
    const row = link.closest('tr');
    expect(row?.textContent).toContain('10% من سعر الاشتراك');
    expect(row?.textContent).toContain('3,000');
    const other = screen.getByRole('link', { name: 'سارة' }).closest('tr');
    expect(other?.textContent).toContain(t.assistants.notSet);
    expect(other?.textContent).toContain('عن كل طالب');
  });

  it('the tabs switch to the commission ledger and to the statements', async () => {
    wrap(<AssistantsPage />);
    await screen.findByRole('link', { name: 'الزهراء' });
    fireEvent.click(screen.getByRole('tab', { name: t.assistants.tabs.commissions }));
    expect(await screen.findByText('سهيلة')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: t.assistants.tabs.statements }));
    expect(await screen.findByText(t.enums.payoutStatus.draft, { selector: 'td *' })).toBeTruthy();
  });

  it('the panel is labelled by its tab and continues the page column', async () => {
    wrap(<AssistantsPage />);
    await screen.findByRole('link', { name: 'الزهراء' });
    const panel = screen.getByRole('tabpanel');
    const tab = screen.getByRole('tab', { name: t.assistants.tabs.list });
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
    expect(panel.className).toContain('flex-1');
  });
});

describe('AssistantDetailPage', () => {
  beforeEach(() => {
    mockApi.reset('read');
    held.list = ['assistantpay.read', 'assistantpay.write'];
  });

  it('opens on the terms tab: the terms form only, no ledger read (UX-R2-18)', async () => {
    wrap(<AssistantDetailPage assistantId="a1" tab="terms" onTab={vi.fn()} />);
    expect(await screen.findByRole('form', { name: t.assistants.terms.title })).toBeTruthy();
    expect(
      screen.getByRole('tab', { name: t.assistants.tabs.terms }).getAttribute('aria-selected'),
    ).toBe('true');
    expect(mockApi.reads()).not.toContainEqual(COMMISSIONS_OF_A1);
  });

  it("the commissions tab shows this assistant's ledger only", async () => {
    wrap(<AssistantDetailPage assistantId="a1" tab="commissions" onTab={vi.fn()} />);
    await screen.findByText('سهيلة');
    expect(mockApi.reads()).toContainEqual(COMMISSIONS_OF_A1);
    expect(screen.queryByRole('form', { name: t.assistants.terms.title })).toBeNull();
  });

  it("the statements tab reads this assistant's statements; a tab click asks the route", async () => {
    const onTab = vi.fn();
    wrap(<AssistantDetailPage assistantId="a1" tab="statements" onTab={onTab} />);
    await vi.waitFor(() =>
      expect(
        mockApi
          .reads()
          .map((r): [string] => [r.path])
          .some(([p]) => p.startsWith('/assistant-pay/statements?assistantId=a1&month=')),
      ).toBe(true),
    );
    fireEvent.click(await screen.findByRole('tab', { name: t.assistants.tabs.commissions }));
    expect(onTab).toHaveBeenCalledWith('commissions');
  });

  it('read-only admins see the terms as text, not a form', async () => {
    held.list = ['assistantpay.read'];
    wrap(<AssistantDetailPage assistantId="a1" tab="terms" onTab={vi.fn()} />);
    expect(await screen.findByText('10% من سعر الاشتراك')).toBeTruthy();
    expect(screen.queryByRole('form', { name: t.assistants.terms.title })).toBeNull();
  });

  it('an unknown assistant is not found', async () => {
    wrap(<AssistantDetailPage assistantId="nope" tab="terms" onTab={vi.fn()} />);
    expect(await screen.findByText(t.assistants.notFound)).toBeTruthy();
  });
});
