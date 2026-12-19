import type { Permission } from '@ab/catalog';
import { systemPermissionsOf } from '@ab/catalog';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import {
  crmInboxApp,
  inboxOn,
  seesEverything,
  type CrmInboxApp,
  type Token,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const without = (role: 'sales', drop: Permission[]) =>
  systemPermissionsOf(role).filter((k) => !drop.includes(k));
let held: Partial<Record<string, readonly Permission[]>> = {};
const resolver = async (u: AuthUser) =>
  held[u.role ?? ''] ?? systemPermissionsOf(u.role ?? 'guardian');

const CASES: { token: Token; keys?: Permission[]; tab: string; status: number; sql?: string }[] = [
  ...['all', 'unassigned', 'mine'].map((tab) => ({
    token: 'admin' as const,
    tab,
    status: 200,
    sql: tab,
  })),
  { token: 'admin', tab: 'students', status: 403 },
  { token: 'sales', tab: 'mine', status: 200, sql: 'mine' },
  { token: 'sales', tab: 'unassigned', status: 200, sql: 'unassigned' },
  { token: 'sales', tab: 'all', status: 200, sql: 'all' },
  { token: 'sales', keys: without('sales', ['inbox.read_all']), tab: 'all', status: 403 },
  { token: 'sales', keys: without('sales', ['inbox.claim']), tab: 'unassigned', status: 403 },
  {
    token: 'sales',
    keys: without('sales', ['inbox.claim']),
    tab: 'mine',
    status: 200,
    sql: 'mine',
  },
  { token: 'teacher', tab: 'students', status: 200, sql: 'all' },
  { token: 'teacher', tab: 'all', status: 403 },
  { token: 'assistant', tab: 'all', status: 403 },
];

describe('the inbox tabs per role × key', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp(resolver);
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    held = {};
  });

  it.each(CASES)('$token ($keys) tab=$tab → $status', async ({ token, keys, tab, status, sql }) => {
    if (keys) held = { [token]: keys };
    const res = await t.call({ method: 'GET', url: `/crm/inbox/conversations?tab=${tab}`, token });
    expect(res.statusCode).toBe(status);
    const asked = sql ? [expect.objectContaining({ tab: sql })] : undefined;
    if (asked) expect(t.inbox.page).toHaveBeenCalledWith(...asked);
    if (!asked) expect(t.inbox.page).not.toHaveBeenCalled();
  });

  it('a 403 tab says tab_not_allowed', async () => {
    held = { sales: without('sales', ['inbox.read_all']) };
    const res = await t.call({
      method: 'GET',
      url: '/crm/inbox/conversations?tab=all',
      token: 'sales',
    });
    expect(res.json().code).toBe('tab_not_allowed');
  });
});
