import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { IMPORT_ID, importStore } from './import-store.fake';

const URL = `/crm/contact-imports/${IMPORT_ID}`;
const FILE = [
  'الاسم,رقم الجوال,ملاحظات',
  '=HYPERLINK("x"),12,-1+1',
  '@SUM(A1),+12,+cmd',
  'سليم,+966500000101,عادي',
].join('\r\n');
const MAPPING = [{ kind: 'name' }, { kind: 'phone' }, { kind: 'note' }];

describe('GET /crm/contact-imports/:id/invalid.csv', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(async () => {
    vi.resetAllMocks();
    switches(t, { contacts: true });
    importStore(t);
    const data_base64 = Buffer.from(FILE).toString('base64');
    await t.call({
      method: 'POST',
      url: '/crm/contact-imports',
      body: { file_name: 'a.csv', data_base64 },
    });
    await t.call({ method: 'PUT', url: URL, body: { mapping: MAPPING } });
    await t.call({ method: 'POST', url: `${URL}/run` });
  });

  it('lists the invalid rows with their reason, each typed cell escaped against formulas', async () => {
    const res = await t.call({ method: 'GET', url: `${URL}/invalid.csv` });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('invalid.csv');
    const lines = res.body
      .replace(/^\uFEFF/, '')
      .trimEnd()
      .split('\r\n');
    expect(lines).toEqual([
      '"الاسم","رقم الجوال","ملاحظات","سبب الاستبعاد"',
      `"'=HYPERLINK(""x"")","12","'-1+1","رقم غير صالح"`,
      `"'@SUM(A1)","+12","'+cmd","رقم غير صالح"`,
    ]);
  });

  it('a valid row never leaves in the download; sales cannot read it', async () => {
    const res = await t.call({ method: 'GET', url: `${URL}/invalid.csv` });
    expect(res.body).not.toContain('+966500000101');
    const sales = await t.call({ method: 'GET', url: `${URL}/invalid.csv`, token: 'sales' });
    expect(sales.statusCode).toBe(403);
  });
});
