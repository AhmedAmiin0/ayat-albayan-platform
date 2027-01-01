import { currentServerNow } from '@ab/client-core';
import type { StaffPresence } from '@ab/shared';
import type { UserRole } from '@ab/catalog';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Me, meQuery } from '@/features/people/auth';
import { t } from '@ab/web-kit';
import { StaffPresenceBody, useStaffPresence } from '@/features/platform/presence';
import { mockCall } from '@ab/testing/mock-call';

/** What the users page does: the online count beside the list, one region per test. */
function Probe() {
  const presence = useStaffPresence();
  if (!presence.shown) return null;
  return (
    <section aria-label={p.staffTitle}>
      {presence.enabled && <span>{p.staffOnline.replace('{n}', String(presence.online))}</span>}
      <StaffPresenceBody query={presence.query} rows={presence.rows} clock={presence.clock} />
    </section>
  );
}

const p = t.presence;
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: {} }));
/** No Realtime (as CI's e2e stack): online comes from a recent last seen. */
const watched = vi.hoisted(() => vi.fn(() => () => undefined));
vi.mock('@ab/client-core', async (orig) => ({
  ...(await orig<object>()),
  watchPresence: watched,
}));

const ago = (minutes: number) =>
  new Date(currentServerNow().getTime() - minutes * 60_000).toISOString();
const row = (name: string, role: UserRole, lastSeenAt: string | null) => ({
  profile_id: name,
  name,
  role,
  last_seen_at: lastSeenAt,
});
const show = (role: UserRole = 'admin') => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const me: Me = { id: 'me', email: null, role, permissions: [] };
  client.setQueryData(meQuery.queryKey, me);
  return render(
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>,
  );
};
const answer = (body: StaffPresence) => mockApi.onRead(() => body);
const region = () => screen.getByRole('region', { name: p.staffTitle });

describe('useStaffPresence + StaffPresenceBody: «حالة الفريق» (docs/33 §2)', () => {
  afterEach(() => mockApi.reset('read'));

  it('online first, then the newest last seen, never seen last; the online count', async () => {
    answer({
      enabled: true,
      staff: [
        row('هدى', 'sales', null),
        row('سالم', 'teacher', ago(30)),
        row('منى', 'admin', ago(1)),
      ],
    });
    show();
    const items = await within(region()).findAllByRole('listitem');
    expect(items.map((li) => li.querySelector('span')?.textContent)).toEqual([
      'منى',
      'سالم',
      'هدى',
    ]);
    expect(items[0]?.textContent).toContain(p.online);
    expect(items[0]?.textContent).toContain(t.activity.roles.admin);
    expect(items[1]?.textContent).toContain(p.lastSeen.replace('{when}', ''));
    expect(items[2]?.textContent).toContain(p.staffNever);
    expect(region().textContent).toContain(p.staffOnline.replace('{n}', '1'));
  });

  it('a role this build does not know: the name without a role word', async () => {
    answer({ enabled: true, staff: [{ ...row('منى', 'admin', null), role: null }] });
    show();
    const item = await within(region()).findByRole('listitem');
    expect(item.textContent).toBe(`منى${p.staffNever}`);
  });

  it('tells the watch who the viewer is, so their own row opens no second channel', async () => {
    answer({ enabled: true, staff: [row('me', 'admin', null), row('سالم', 'teacher', null)] });
    show();
    await within(region()).findAllByRole('listitem');
    expect(watched).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ profileIds: ['me', 'سالم'], selfId: 'me' }),
    );
  });

  it('the list flows with the page: no scroll box of its own (docs/66 §1)', async () => {
    answer({ enabled: true, staff: [row('منى', 'admin', ago(1))] });
    show();
    const list = (await within(region()).findAllByRole('listitem'))[0]?.parentElement;
    expect(list?.className).not.toMatch(/overflow|max-h/);
  });

  it('loading, then empty', async () => {
    answer({ enabled: true, staff: [] });
    show();
    expect(within(region()).getByRole('status')).toBeTruthy();
    expect(await screen.findByText(p.staffEmpty)).toBeTruthy();
  });

  it('presence off: the «القيم» note, no count', async () => {
    answer({ enabled: false, staff: [] });
    show();
    expect(await screen.findByText(p.off)).toBeTruthy();
    expect(region().textContent).not.toContain(p.staffOnline.replace('{n}', ''));
  });

  it('a failed read: the error line', async () => {
    mockApi.onRead(() => Promise.reject(new Error('boom')));
    show();
    expect((await screen.findByText(p.loadError)).getAttribute('role')).toBe('alert');
  });

  it('not an admin: nothing, no request', () => {
    const { container } = show('sales');
    expect(container.textContent).toBe('');
    expect(mockApi.reads()).toHaveLength(0);
  });
});
