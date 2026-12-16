import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderPanel } from '@/features/messaging/numbers/numbers-test-kit';
import {
  findAppCard,
  renderAppsTab,
} from '@/features/messaging/numbers/meta-apps/testing/meta-apps-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const m = t.metaApps;

afterEach(() => apiFetch.mockReset());

describe('«إعدادات فيسبوك» tab', () => {
  it('sits beside «الأرقام», which opens first', async () => {
    renderPanel(apiFetch);
    const numbersTab = screen.getByRole('tab', { name: m.tabs.numbers });
    expect(numbersTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: m.tabs.apps })).toBeTruthy();
    expect(await screen.findByRole('article', { name: 'Notifications line' })).toBeTruthy();
    expect(screen.queryByRole('article', { name: 'Academy app' })).toBeNull();
  });

  it('lists each app: ids, version, state, linked numbers and whether each secret is saved', async () => {
    renderAppsTab(apiFetch);
    const card = await findAppCard('Academy app');
    expect(within(card).getByText('1234567890')).toBeTruthy();
    expect(within(card).getByText('5550001')).toBeTruthy();
    expect(within(card).getByText('v23.0')).toBeTruthy();
    expect(within(card).getByText(m.fields.enabled)).toBeTruthy();
    expect(within(card).getByText(m.fields.linked.replace('{count}', '2'))).toBeTruthy();
    expect(within(card).getAllByText(m.secrets.set)).toHaveLength(2);
    expect(within(card).getAllByText(m.secrets.unset)).toHaveLength(1);
    const spare = await findAppCard('Spare app');
    expect(within(spare).getByText(m.fields.disabled)).toBeTruthy();
    expect(within(spare).getAllByText(m.secrets.unset)).toHaveLength(3);
  });

  it('says when there is none', async () => {
    renderAppsTab(apiFetch, { metaApps: [] });
    expect(await screen.findByText(m.empty)).toBeTruthy();
  });

  it('a failed load says so', async () => {
    renderPanel(apiFetch);
    apiFetch.mockImplementation(async (path: string) => {
      if (path === '/admin/meta-apps') throw new Error('down');
      return [];
    });
    fireEvent.click(screen.getByRole('tab', { name: m.tabs.apps }));
    expect(await screen.findByText(m.loadError)).toBeTruthy();
  });
});
