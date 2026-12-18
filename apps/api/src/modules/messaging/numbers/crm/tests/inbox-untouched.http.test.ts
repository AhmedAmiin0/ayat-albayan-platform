import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CRM_SETTING_KEYS, SETTING_DEFAULTS } from '@ab/settings';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_SRC } from '@/common/db/repo-paths.test-util';
import { SettingsService } from '@/common/settings/settings.service';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { OwnNumbers } from '@/modules/messaging/numbers';
import { inboxApp } from '@/modules/messaging/inbox/test-app';

// docs/77 §5 hard rule: today's inbox keeps working whatever the CRM switches say. No inbox,
// chat-list or saved-reply file reaches the CRM gate, and the chats list answers with all off.
const TODAY = ['inbox', 'chat-lists', 'saved-replies'].map((d) =>
  join(API_SRC, 'modules', 'messaging', d),
);

const sources = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.ts'))
    .map((f) => readFileSync(join(f.parentPath, f.name), 'utf8'));

describe("today's inbox with every crm_* switch off", () => {
  let t: Awaited<ReturnType<typeof inboxApp>>;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(t.app.get(OwnNumbers), 'phones').mockResolvedValue(new Set());
    vi.spyOn(t.app.get(SettingsService), 'all').mockResolvedValue(SETTING_DEFAULTS);
    t.queries.list.mockResolvedValue({ items: [threadRow()], total: 1 });
    t.queries.familyTags.mockResolvedValue(new Map());
    t.queries.unsupported.mockImplementation(async (rows: unknown[]) => rows);
  });

  it('every switch reads off', async () => {
    const all = await t.app.get(SettingsService).all();
    expect(CRM_SETTING_KEYS.map((k) => all[k])).toEqual(CRM_SETTING_KEYS.map(() => false));
  });

  it('the chats list still answers for the admin and for sales', async () => {
    for (const token of ['admin', 'sales']) {
      const res = await t.call({ method: 'GET', url: '/threads', token });
      expect(res.statusCode).toBe(200);
    }
    expect(t.queries.list).toHaveBeenCalled();
  });

  it("no file of today's inbox asks the CRM gate", () => {
    for (const dir of TODAY)
      for (const text of sources(dir))
        expect(text).not.toMatch(/modules\/messaging\/numbers\/crm|CrmSection/);
  });
});
