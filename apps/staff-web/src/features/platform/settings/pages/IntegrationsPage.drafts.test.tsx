import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { integrationItems } from '@/features/platform/integrations/integrations.fixture';
import { t } from '@ab/web-kit';
import { IntegrationsPage } from './IntegrationsPage';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({ ...(await orig<object>()), apiFetch, apiSend }));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const s = t.integrations;
const FX = s.keys.FX_API_URL.label;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

function renderPage() {
  const guard = vi.fn((names: readonly string[]) => <output data-testid="guard">{names.join('|')}</output>);
  routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
  renderWithClient(<IntegrationsPage renderGuard={guard} />);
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
    const names = renderPage();
    const label = s.keys.LIVEKIT_API_SECRET.label;
    fireEvent.change(await screen.findByLabelText(label), { target: { value: 'typed' } });
    expect(names()).toBe(label);
  });

  it('a successful save clears the names; a failed one keeps them', async () => {
    const names = renderPage();
    fireEvent.change(await screen.findByLabelText(FX), { target: { value: 'https://fx.example/a' } });
    apiSend.mockRejectedValueOnce(new Error('down'));
    fireEvent.click(screen.getByRole('button', { name: s.saveValues }));
    await screen.findByText(t.common.error);
    expect(names()).toBe(FX);
    const saved = integrationItems().map((i) => (i.key === 'FX_API_URL' ? { ...i, value: 'https://fx.example/a' } : i));
    apiSend.mockResolvedValueOnce(saved);
    fireEvent.click(screen.getByRole('button', { name: s.saveValues }));
    await waitFor(() => expect(names()).toBe(''));
  });
});
