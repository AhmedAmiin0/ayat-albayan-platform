import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { integrationItems } from '@/features/platform/integrations/integrations.fixture';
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
const FX = s.keys.FX_API_URL.label;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

function Routed({
  first,
  onTab,
}: {
  first: IntegrationsTab;
  onTab: (tab: IntegrationsTab) => void;
}) {
  const [tab, setTab] = useState(first);
  const pick = (next: IntegrationsTab) => {
    onTab(next);
    setTab(next);
  };
  return <IntegrationsPage tab={tab} onTab={pick} />;
}

function renderTab(tab: IntegrationsTab) {
  const onTab = vi.fn();
  routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
  renderWithClient(<Routed first={tab} onTab={onTab} />);
  const show = (next: IntegrationsTab) =>
    fireEvent.click(screen.getByRole('tab', { name: s.tabs[next] }));
  return { onTab, show };
}

describe('«التكاملات» shows one section at a time (UX-R2-11)', () => {
  it('a vertical tab strip of eight sections; the open one names its panel', async () => {
    renderTab('notifications');
    await screen.findByRole('button', { name: s.saveValues });
    const strip = screen.getByRole('tablist', { name: s.tabs.label });
    const names = within(strip)
      .getAllByRole('tab')
      .map((tab) => tab.textContent);
    expect(names).toEqual([
      s.tabs.live,
      s.tabs.notifications,
      s.tabs.fx,
      s.tabs.google,
      s.tabs.answers,
      s.tabs.media,
      s.tabs.storage,
      s.tabs.payment,
    ]);
    const open = screen.getByRole('tab', { name: s.tabs.notifications });
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(open.id);
  });

  it('only the open tab’s groups render', async () => {
    renderTab('notifications');
    await screen.findByRole('button', { name: s.saveValues });
    expect(screen.getByRole('group', { name: s.groups.expo })).toBeTruthy();
    expect(screen.getByRole('group', { name: s.groups.web_push })).toBeTruthy();
    expect(screen.queryByRole('group', { name: s.groups.livekit })).toBeNull();
    expect(screen.queryByRole('group', { name: s.groups.stripe })).toBeNull();
  });

  it('picking a tab asks the route for it', async () => {
    const { onTab } = renderTab('live');
    await screen.findByRole('button', { name: s.saveValues });
    fireEvent.click(screen.getByRole('tab', { name: s.tabs.storage }));
    expect(onTab).toHaveBeenCalledWith('storage');
  });

  it('an edit survives a tab switch and the one save sends it from another tab', async () => {
    const { show } = renderTab('fx');
    fireEvent.change(await screen.findByLabelText(FX), {
      target: { value: 'https://fx.example/latest' },
    });
    show('payment');
    expect(screen.queryByLabelText(FX)).toBeNull();
    apiSend.mockResolvedValue(integrationItems());
    fireEvent.click(screen.getByRole('button', { name: s.saveValues }));
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1));
    expect(JSON.stringify(apiSend.mock.calls[0])).toContain('https://fx.example/latest');
  });

  it('a wrong value in a hidden tab opens that tab and nothing is sent', async () => {
    const { onTab, show } = renderTab('fx');
    fireEvent.change(await screen.findByLabelText(FX), { target: { value: 'not a link' } });
    show('payment');
    onTab.mockClear();
    fireEvent.click(screen.getByRole('button', { name: s.saveValues }));
    expect(onTab).toHaveBeenCalledWith('fx');
    expect(await screen.findByLabelText(FX)).toBeTruthy();
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('the save row stays in view at the bottom while editing', async () => {
    renderTab('live');
    const save = await screen.findByRole('button', { name: s.saveValues });
    expect(save.closest('.sticky')?.className).toContain('sticky');
  });
});
