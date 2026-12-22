import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { IMPORT_ID, importStore } from './import-store.fake';

const URL = `/crm/contact-imports/${IMPORT_ID}`;
const OWN = '+966500000190';
const FILE = ['الاسم,رقم الجوال', `الأكاديمية,${OWN}`, 'سليم,+966500000101'].join('\r\n');
const MAPPING = [{ kind: 'name' }, { kind: 'phone' }];
const UPLOAD = { file_name: 'a.csv', data_base64: Buffer.from(FILE).toString('base64') };
const ACADEMY_ROW = `"الأكاديمية","${OWN}","رقم من أرقام الأكاديمية"`;

describe("an academy's own number in the file is an invalid row (docs/77 «Import»)", () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(async () => {
    vi.resetAllMocks();
    switches(t, { contacts: true });
    importStore(t, { own: new Set([OWN]) });
    await t.call({ method: 'POST', url: '/crm/contact-imports', body: UPLOAD });
  });

  const download = async () =>
    (await t.call({ method: 'GET', url: `${URL}/invalid.csv` })).body.replace(/^\uFEFF/, '');

  it('the preview, the report and the invalid-rows file agree on it', async () => {
    const summary = (await t.call({ method: 'PUT', url: URL, body: { mapping: MAPPING } })).json()
      .summary;
    expect(summary).toMatchObject({ rows: 2, created: 1, invalid: 1, skipped: 0 });
    expect(await download()).toContain(ACADEMY_ROW);
    const run = await t.call({ method: 'POST', url: `${URL}/run` });
    expect(run.json().totals).toEqual(summary);
    expect(await download()).toContain(ACADEMY_ROW);
  });
});
