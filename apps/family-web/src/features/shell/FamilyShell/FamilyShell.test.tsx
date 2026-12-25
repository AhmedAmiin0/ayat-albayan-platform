import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Me, meQuery, t } from '@ab/web-kit';
import type { PushEnv } from '@ab/web-kit/push/web-push-support';
import { home, kid } from '@ab/web-kit/testing';
import { renderAt } from '@/test/render-at';
import { FamilyShell } from './FamilyShell';
import { mockCall } from '@ab/testing/mock-call';
import { realtime } from '@ab/testing/presence-realtime';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', async () => {
  const fake = await import('@ab/testing/presence-realtime');
  return fake.realtime.module();
});
// A browser that can take push and has not yet: jsdom alone reads as unsupported.
vi.mock('@ab/web-kit/push/web-push-support', async (orig) => ({
  ...(await orig<object>()),
  readPushEnv: (): PushEnv => ({
    hasServiceWorker: true,
    hasPushManager: true,
    hasNotification: true,
    permission: 'default',
    isIos: false,
    isStandalone: false,
  }),
}));

const GUARDIAN: Me = { id: 'g1', email: null, role: 'guardian', permissions: [] };

beforeEach(() => {
  mockApi.reset('read');
  realtime.reset();
  mockApi.answer('GET', '/me/web-push/key', { publicKey: 'AQID' });
  mockApi.onRead(async ({ path }) =>
    path === '/portal/me' ? home({ kind: 'student', students: [kid()] }) : { items: [], unread: 0 },
  );
});

describe('FamilyShell', () => {
  it('the page inside the main landmark', async () => {
    renderAt(
      <FamilyShell>
        <p>page</p>
      </FamilyShell>,
      '/portal',
    );
    expect(within(await screen.findByRole('main')).getByText('page')).toBeTruthy();
  });

  it('a sticky bar in the page sits under the sticky header, not behind it', async () => {
    renderAt(
      <FamilyShell>
        <p>page</p>
      </FamilyShell>,
      '/portal',
    );
    const main = await screen.findByRole('main');
    expect(main.parentElement?.className).toContain('ab-under-family-head');
  });

  it('the app name twice (rail and header), the tabs and the bell', async () => {
    renderAt(
      <FamilyShell>
        <p>page</p>
      </FamilyShell>,
      '/portal',
    );
    expect(await screen.findByRole('link', { name: t.portal.app.tabs.home })).toBeTruthy();
    expect(screen.getAllByText(t.familyApp.signIn.wordmark)).toHaveLength(2);
    expect(screen.getByRole('link', { name: t.bell.open })).toBeTruthy();
  });

  it('asks for browser push once, first in the page (R-NOT-01)', async () => {
    renderAt(
      <FamilyShell>
        <p>page</p>
      </FamilyShell>,
      '/portal',
    );
    const offer = await screen.findByRole('region', { name: t.bell.push.banner.label });
    expect(screen.getByRole('main').firstElementChild).toBe(offer);
    expect(screen.getAllByRole('region', { name: t.bell.push.banner.label })).toHaveLength(1);
  });

  it('shows the family online to its teacher while a page is open (docs/33 §1.1)', async () => {
    mockApi.answer('GET', '/presence/me', { enabled: true });
    const { client } = renderAt(
      <FamilyShell>
        <p>page</p>
      </FamilyShell>,
      '/portal',
    );
    client.setQueryData<Me | null>(meQuery.queryKey, GUARDIAN);
    await waitFor(() => expect(realtime.isOpen(GUARDIAN.id)).toBe(true));
    realtime.joinAll();
    expect(realtime.tracked(GUARDIAN.id)).toHaveLength(1);
  });
});
