import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { byPath, mockCall } from '@ab/testing/mock-call';
import {
  changeName,
  G,
  openRule,
} from '@/features/platform/settings/values/gender-rule/gender-rule.testing';
import { findRow, renderValues } from '@/features/platform/settings/values/values-test-utils';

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
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  apiFetch.mockReset();
});

describe('«من يدرّس الطالبات؟» on a narrow screen', () => {
  it('two columns: the answer with «غيّر» beside it, which opens the bottom sheet', async () => {
    renderValues(apiFetch);
    const row = await findRow(G.name);
    const change = await within(row).findByRole('button', { name: changeName(G.onlyWomen) });
    expect(within(row).getAllByRole('cell')).toHaveLength(1);
    expect(change.closest('td')?.textContent).toContain(G.onlyWomen);
    expect(change.className).toContain('min-h-11');
    expect(within(row).queryByText(G.hint)).toBeNull();
    expect((await openRule()).className).toContain('max-sm:rounded-t-lg');
  });

  it('who may not change it: the answer and who may', async () => {
    renderValues(apiFetch, { rule: { on: false, may_change: false } });
    const row = await findRow(G.name);
    expect(await within(row).findByText(G.holder)).toBeTruthy();
    expect(within(row).getByText(G.menToo)).toBeTruthy();
    expect(screen.queryByRole('button', { name: new RegExp(`^${G.change} `) })).toBeNull();
  });
});
