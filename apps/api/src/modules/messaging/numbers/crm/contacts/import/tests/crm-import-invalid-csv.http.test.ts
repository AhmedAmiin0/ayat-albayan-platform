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
const UPLOAD = { file_name: 'a.csv', data_base64: Buffer.from(FILE).toString('base64') };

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
    await t.call({ method: 'POST', url: '/crm/contact-imports', body: UPLOAD });
    await t.call({ method: 'PUT', url: URL, body: { mapping: MAPPING } });
  });

  const download = () => t.call({ method: 'GET', url: `${URL}/invalid.csv` });
  const run = () => t.call({ method: 'POST', url: `${URL}/run` });

  it('lists the invalid rows after the preview, before the run (review 2.13)', async () => {
    const res = await download();
    expect(t.importRows.hold).not.toHaveBeenCalled();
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
    await run();
    expect((await download()).body).toBe(res.body);
  });

  it('is only the header for an import not previewed yet', async () => {
    await t.call({ method: 'POST', url: '/crm/contact-imports', body: UPLOAD });
    expect(
      (await download()).body
        .replace(/^\uFEFF/, '')
        .trimEnd()
        .split('\r\n'),
    ).toHaveLength(1);
  });

  it('a valid row never leaves in the download; sales cannot read it', async () => {
    await run();
    const res = await download();
    expect(res.body).not.toContain('+966500000101');
    const sales = await t.call({ method: 'GET', url: `${URL}/invalid.csv`, token: 'sales' });
    expect(sales.statusCode).toBe(403);
  });
});
