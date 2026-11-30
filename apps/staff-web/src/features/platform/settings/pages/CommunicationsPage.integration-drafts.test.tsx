import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { integrationItems } from '@/features/platform/integrations/integrations.fixture';
import { t } from '@ab/web-kit';
import { renderCommunications } from '@/features/platform/settings/pages/testing/communications-test-kit';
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

const h = t.communicationsHub;
const s = t.integrations;
const tabs = t.settingsPages.communicationsTabs;
const ALLOW = s.keys.WA_ALLOWED_RECIPIENTS.label;
const KAPSO_KEY = s.keys.KAPSO_API_KEY.label;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

function renderSafety() {
  const guard = vi.fn((names: readonly string[]) => (
    <output data-testid="guard">{names.join('|')}</output>
  ));
  renderCommunications({
    read: apiFetch,
    tab: 'safety',
    integrations: integrationItems(),
    renderGuard: guard,
  });
  return () => screen.getByTestId('guard').textContent;
}

describe('«التواصل» keeps integration edits across tabs (UX-R2-1)', () => {
  it('an allow-list edit survives a tab switch and is named by the leave guard', async () => {
    const names = renderSafety();
    fireEvent.change(await screen.findByLabelText(ALLOW), { target: { value: '+15550000001' } });
    expect(names()).toBe(ALLOW);
    fireEvent.click(screen.getByRole('tab', { name: tabs.overview }));
    expect(screen.queryByLabelText(ALLOW)).toBeNull();
    expect(names()).toBe(ALLOW);
    fireEvent.click(screen.getByRole('tab', { name: tabs.safety }));
    expect((await screen.findByLabelText<HTMLInputElement>(ALLOW)).value).toBe('+15550000001');
  });

  it('a typed secret survives switching the driver; nothing is sent', async () => {
    const names = renderSafety();
    await screen.findByLabelText(ALLOW);
    fireEvent.click(screen.getByRole('button', { name: h.safetyDrivers.kapso }));
    fireEvent.change(await screen.findByLabelText(KAPSO_KEY), { target: { value: 'typed-key' } });
    fireEvent.click(screen.getByRole('button', { name: h.safetyDrivers.guard }));
    expect(names()).toBe(KAPSO_KEY);
    fireEvent.click(screen.getByRole('button', { name: h.safetyDrivers.kapso }));
    expect((await screen.findByLabelText<HTMLInputElement>(KAPSO_KEY)).value).toBe('typed-key');
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('typing a value back to the saved one leaves nothing to guard', async () => {
    const names = renderSafety();
    const field = await screen.findByLabelText(ALLOW);
    fireEvent.change(field, { target: { value: '+15550000001' } });
    fireEvent.change(field, { target: { value: '' } });
    expect(names()).toBe('');
  });
});
