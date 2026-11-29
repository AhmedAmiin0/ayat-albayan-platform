import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { integrationItems } from '@/features/platform/integrations/integrations.fixture';
import { t } from '@ab/web-kit';
import type { IntegrationsTab } from '@/features/platform/integrations';
import { IntegrationsPage } from '@/features/platform/settings/pages/IntegrationsPage';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const s = t.integrations;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('«التكاملات» page', () => {
  it('the integrations form under its title; no Google on this page', async () => {
    routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
    renderWithClient(<IntegrationsPage tab="live" onTab={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(s.title);
    expect(await screen.findByRole('button', { name: s.saveValues })).toBeTruthy();
    expect(screen.queryByRole('tablist', { name: t.googleSync.tabs.label })).toBeNull();
    expect(screen.queryByText(t.googleSync.intro)).toBeNull();
  });

  it('only the services that are not messaging; WhatsApp, Kapso and the guards are on «التواصل» › «الحماية»', async () => {
    routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
    renderWithClient(<IntegrationsPage tab="live" onTab={vi.fn()} />);
    await screen.findByRole('button', { name: s.saveValues });
    for (const g of ['calls', 'livekit'] as const)
      expect(screen.getByRole('group', { name: s.groups[g] })).toBeTruthy();
    for (const g of ['wa_notifications', 'wa_chat', 'kapso', 'wa_safety'] as const)
      expect(screen.queryByRole('group', { name: s.groups[g] })).toBeNull();
    expect(screen.getByText(t.communicationsHub.movedToComms)).toBeTruthy();
    const link = screen.getByRole('link', { name: t.communicationsHub.movedToCommsLink });
    expect(link.getAttribute('href')).toBe('/admin/settings/communications?tab=safety');
  });

  it('the title shows once: the panel’s same-named h2 only names its region (visually hidden)', () => {
    routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
    renderWithClient(<IntegrationsPage tab="live" onTab={vi.fn()} />);
    const h2 = screen.getByRole('heading', { level: 2, name: s.title });
    expect(h2.parentElement?.parentElement?.className).toContain('[&>section>h2]:sr-only');
    expect(h2.closest('section')?.getAttribute('aria-labelledby')).toBe(h2.id);
  });

  it('a save says so in the one toast', async () => {
    routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
    renderWithClient(<IntegrationsPage tab="fx" onTab={vi.fn()} />);
    await screen.findByRole('button', { name: s.saveValues });
    expect(screen.queryAllByRole('status')).toHaveLength(0);
    apiSend.mockResolvedValue(integrationItems());
    fireEvent.change(screen.getByLabelText(s.keys.FX_API_URL.label), {
      target: { value: 'https://fx.example/latest' },
    });
    fireEvent.click(screen.getByRole('button', { name: s.saveValues }));
    await waitFor(() => expect(screen.getAllByRole('status')).toHaveLength(1));
  });
});

const FX = s.keys.FX_API_URL.label;

function renderPage(tab: IntegrationsTab = 'fx') {
  const guard = vi.fn((names: readonly string[]) => (
    <output data-testid="guard">{names.join('|')}</output>
  ));
  routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
  renderWithClient(<IntegrationsPage tab={tab} onTab={vi.fn()} renderGuard={guard} />);
  return () => screen.getByTestId('guard').textContent;
}

describe('«التكاملات» asks before leaving with unsaved values', () => {
  it('no unsaved value: the guard gets no names', async () => {
    const names = renderPage();
    await screen.findByRole('button', { name: s.saveValues });
    expect(names()).toBe('');
  });

  it('an edited field is named; typing it back drops it', async () => {
    const names = renderPage();
    await screen.findByLabelText(FX);
    fireEvent.change(screen.getByLabelText(FX), { target: { value: 'https://fx.example/latest' } });
    expect(names()).toBe(FX);
    fireEvent.change(screen.getByLabelText(FX), { target: { value: '' } });
    expect(names()).toBe('');
  });

  it('a typed secret is named too', async () => {
    const names = renderPage('live');
    const label = s.keys.LIVEKIT_API_SECRET.label;
    fireEvent.change(await screen.findByLabelText(label), { target: { value: 'typed' } });
    expect(names()).toBe(label);
  });

  it('a successful save clears the names; a failed one keeps them', async () => {
    const names = renderPage();
    fireEvent.change(await screen.findByLabelText(FX), {
      target: { value: 'https://fx.example/a' },
    });
    apiSend.mockRejectedValueOnce(new Error('down'));
    fireEvent.click(screen.getByRole('button', { name: s.saveValues }));
    await screen.findByText(t.common.error);
    expect(names()).toBe(FX);
    const saved = integrationItems().map((i) =>
      i.key === 'FX_API_URL' ? { ...i, value: 'https://fx.example/a' } : i,
    );
    apiSend.mockResolvedValueOnce(saved);
    fireEvent.click(screen.getByRole('button', { name: s.saveValues }));
    await waitFor(() => expect(names()).toBe(''));
  });
});
