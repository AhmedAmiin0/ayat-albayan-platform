import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { PROFILE, renderWithClient } from '@/features/people/account/account-test-kit';
import {
  AccountPage,
  accountTabSearch,
  accountTabSearchOf,
} from '@/features/people/account/AccountPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(() => PROFILE);
});

const regions = () => screen.getAllByRole('region').map((r) => r.getAttribute('aria-labelledby'));

describe('AccountPage tabs (UX-R2-78)', () => {
  it('the profile tab holds photo, name, phone and email, never the password', async () => {
    renderWithClient(<AccountPage tab="profile" onTab={vi.fn()} />);
    expect(await screen.findByRole('region', { name: t.account.name.title })).toBeTruthy();
    expect(screen.queryByRole('region', { name: t.account.password.title })).toBeNull();
    expect(screen.queryByRole('region', { name: t.settings.sections.appearance })).toBeNull();
    expect(regions()).toHaveLength(4);
  });

  it('the security tab holds only the password', async () => {
    renderWithClient(<AccountPage tab="security" onTab={vi.fn()} />);
    expect(await screen.findByRole('region', { name: t.account.password.title })).toBeTruthy();
    expect(regions()).toHaveLength(1);
  });

  it('a tab press asks the route for that tab', () => {
    const onTab = vi.fn();
    renderWithClient(<AccountPage tab="profile" onTab={onTab} />);
    const strip = screen.getByRole('tablist', { name: t.account.tabs.label });
    expect(strip).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: t.account.tabs.appearance }));
    expect(onTab).toHaveBeenCalledWith('appearance');
  });

  it('the open tab owns the panel', () => {
    renderWithClient(<AccountPage tab="security" onTab={vi.fn()} />);
    const tab = screen.getByRole('tab', { name: t.account.tabs.security });
    expect(tab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(tab.id);
  });
});

describe('account ?tab= (docs/66 §1)', () => {
  it('reads a known tab and drops anything else to the default', () => {
    expect(accountTabSearch.parse({ tab: 'security' })).toEqual({ tab: 'security' });
    expect(accountTabSearch.parse({ tab: 'billing' })).toEqual({ tab: undefined });
    expect(accountTabSearch.parse({})).toEqual({ tab: undefined });
  });

  it('the profile tab leaves ?tab= out', () => {
    expect(accountTabSearchOf('profile')).toEqual({ tab: undefined });
    expect(accountTabSearchOf('appearance')).toEqual({ tab: 'appearance' });
  });
});
