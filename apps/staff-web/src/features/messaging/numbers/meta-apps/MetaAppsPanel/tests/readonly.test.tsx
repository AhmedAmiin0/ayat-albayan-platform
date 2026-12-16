import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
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
  usePermissions: () => ({
    permissions: ['settings.read'],
    can: (p: string) => p === 'settings.read',
  }),
}));

const m = t.metaApps;

afterEach(() => apiFetch.mockReset());

describe('«إعدادات فيسبوك» without numbers.manage', () => {
  it('shows the cards and the secret chips with no button and no field', async () => {
    renderAppsTab(apiFetch);
    const card = await findAppCard('Academy app');
    expect(within(card).getAllByText(m.secrets.set)).toHaveLength(2);
    expect(screen.getByText(m.readOnly)).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(document.querySelectorAll('input')).toHaveLength(0);
  });
});
