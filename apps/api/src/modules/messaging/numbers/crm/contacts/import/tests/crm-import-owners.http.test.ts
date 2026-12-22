import { anImportFile } from '@ab/shared/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { IMPORT_ID, importStore } from './import-store.fake';

const URL = `/crm/contact-imports/${IMPORT_ID}`;
const KNOWN = '+966500000102';
const FILE = anImportFile()
  .row({ name: 'أ', phone: '+966500000101' })
  .row({ name: 'ب', phone: KNOWN })
  .row({ name: 'ج', instagram: '@Someone' })
  .build();
const MAPPING = [{ kind: 'name' }, { kind: 'phone' }, { kind: 'instagram' }];

describe('the owner of each imported row (POST /crm/contact-imports/:id/run)', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(async () => {
    vi.resetAllMocks();
    t.keys.clear();
    switches(t, { contacts: true });
    importStore(t, { known: new Set([KNOWN]) });
    const data_base64 = Buffer.from(FILE).toString('base64');
    await t.call({
      method: 'POST',
      url: '/crm/contact-imports',
      body: { file_name: 'a.csv', data_base64 },
    });
  });

  const runWith = async (owner: object) => {
    await t.call({ method: 'PUT', url: URL, body: { mapping: MAPPING, owner } });
    await t.call({ method: 'POST', url: `${URL}/run` });
    return t.imports.apply.mock.calls.flatMap((c) => c[0].rows);
  };

  it('«auto» hands turns only to rows that end on a chat', async () => {
    t.imports.turns.mockResolvedValue([
      { profile_id: USERS.sales.id, available: true, last_assigned_at: null },
      { profile_id: USERS.sales2.id, available: true, last_assigned_at: '2026-12-01T00:00:00Z' },
    ]);
    expect(await runWith({ kind: 'auto' })).toEqual([
      expect.objectContaining({ row_no: 1, owner: USERS.sales.id }),
      expect.objectContaining({ row_no: 2, owner: USERS.sales2.id }),
      expect.objectContaining({ row_no: 3, owner: null }),
    ]);
  });

  it('under fill a named owner is still sent for a contact that has an owner', async () => {
    t.contacts.owners.mockResolvedValue(new Set([USERS.sales.id]));
    const match = t.imports.match.getMockImplementation();
    t.imports.match.mockImplementation(async (input) => {
      const found = new Map(await match?.(input));
      const known = found.get(`phone:${KNOWN}`);
      if (known) found.set(`phone:${KNOWN}`, { ...known, has_owner: true });
      return found;
    });
    expect(await runWith({ kind: 'profile', profile_id: USERS.sales.id })).toEqual([
      expect.objectContaining({ row_no: 1, owner: USERS.sales.id }),
      expect.objectContaining({ row_no: 2, owner: USERS.sales.id }),
      expect.objectContaining({ row_no: 3, owner: null }),
    ]);
  });
});
