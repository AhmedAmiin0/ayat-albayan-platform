import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ShortLinkRules } from '@ab/shared';
import {
  LINK_SETTINGS,
  linksApp,
} from '@/modules/platform/short-links-admin/short-links-admin.app.fakes';

type App = Awaited<ReturnType<typeof linksApp>>;
const OWNERS = [{ id: '00000000-0000-4000-8000-0000000000b1', full_name: 'Sales One' }];

describe('GET /short-links/rules: the days and sites the server itself uses (docs/19)', () => {
  let t: App;
  beforeAll(async () => {
    t = await linksApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.settings.read.mockResolvedValue(LINK_SETTINGS);
    t.people.owners.mockResolvedValue(OWNERS);
  });
  const read = async (token: 'sales' | 'admin') => {
    const res = await t.call({ method: 'GET', url: '/short-links/rules', token });
    expect(res.statusCode).toBe(200);
    return res.json<ShortLinkRules>();
  };

  it('sales: the days and the sites, and no list of who made links', async () => {
    const rules = await read('sales');
    expect(rules).toMatchObject({ defaultDays: 7, purgeDays: 30 });
    expect(rules.hosts).toContain('meet.google.com');
    expect(Object.keys(rules).sort()).toEqual(['defaultDays', 'hosts', 'purgeDays']);
    expect(t.people.owners).not.toHaveBeenCalled();
  });

  it('the admin, who sees every link, also gets everyone who made one', async () => {
    const rules = await read('admin');
    expect(rules).toMatchObject({ defaultDays: 7, purgeDays: 30 });
    expect(rules.owners).toEqual([{ id: OWNERS[0]?.id, name: 'Sales One' }]);
  });

  it('a teacher is refused, nothing read', async () => {
    const res = await t.call({ method: 'GET', url: '/short-links/rules', token: 'teacher' });
    expect(res.statusCode).toBe(403);
    expect(t.settings.read).not.toHaveBeenCalled();
  });

  it('a changed setting shows on the next read', async () => {
    await read('sales');
    t.settings.read.mockResolvedValue({
      ...LINK_SETTINGS,
      short_link_default_days: 10,
      short_link_purge_days: 14,
      short_link_extra_hosts: 'forms.example.org',
    });
    const rules = await read('sales');
    expect(rules).toMatchObject({ defaultDays: 10, purgeDays: 14 });
    expect(rules.hosts).toContain('forms.example.org');
  });

  it('never mistaken for a link whose code is «rules»', async () => {
    await read('admin');
    expect(t.links.byCode).not.toHaveBeenCalled();
  });
});
