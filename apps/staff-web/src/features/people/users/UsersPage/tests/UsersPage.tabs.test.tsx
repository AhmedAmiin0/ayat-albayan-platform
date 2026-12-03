import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRole } from '@ab/catalog';
import { type Me, meQuery } from '@/features/people/auth';
import { t } from '@ab/web-kit';
import { UsersPage } from '@/features/people/users/UsersPage';
import { fakeApi, granted, renderWithClient } from '@/features/people/users/users-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: {} }));
vi.mock('@ab/client-core', async (orig) => ({
  ...(await orig<object>()),
  watchPresence: () => () => undefined,
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [...granted], can: (p: string) => granted.has(p) }),
}));

const T = t.users.tabs;
const STAFF = {
  enabled: true,
  staff: [{ profile_id: 'p1', name: 'Staff One', role: 'admin', last_seen_at: null }],
};
const answers = fakeApi();
const api = async (path: string) => (path.includes('presence') ? STAFF : answers(path));

function show(role: UserRole, tab: 'accounts' | 'online' = 'accounts', onTab = vi.fn()) {
  const view = renderWithClient(<UsersPage tab={tab} onTab={onTab} />);
  const me: Me = { id: 'me', email: null, role, permissions: [] };
  view.client.setQueryData(meQuery.queryKey, me);
  return onTab;
}

describe('UsersPage: one list per view (UX-R2-20)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.onRead(byPath(api));
    granted.clear();
    granted.add('users.read');
  });

  it('an admin gets the accounts and online-now tabs; accounts shows the table only', async () => {
    const onTab = show('admin');
    expect(await screen.findByRole('tab', { name: T.accounts })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'سارة أحمد' })).toBeTruthy();
    expect(screen.queryByText('Staff One')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(T.online) }));
    expect(onTab).toHaveBeenCalledWith('online');
  });

  it('the online tab shows the staff list and no users table', async () => {
    show('admin', 'online');
    expect(await screen.findByText('Staff One')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'سارة أحمد' })).toBeNull();
    expect(screen.getByRole('tabpanel')).toBeTruthy();
  });

  it('anyone else sees the accounts list without a tab strip', async () => {
    show('assistant');
    expect(await screen.findByRole('button', { name: 'سارة أحمد' })).toBeTruthy();
    expect(screen.queryByRole('tablist')).toBeNull();
  });
});
