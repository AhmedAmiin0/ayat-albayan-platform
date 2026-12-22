import { CRM_IMPORT_MAX_BYTES } from '@ab/shared';
import { anImportFile } from '@ab/shared/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { IMPORT_ID, importStore } from './import-store.fake';

const b64 = (text: string | Buffer) => Buffer.from(text).toString('base64');
const upload = (data: string, opts: { name?: string; token?: 'admin' | 'sales' } = {}) => ({
  method: 'POST' as const,
  url: '/crm/contact-imports',
  token: opts.token ?? 'admin',
  body: { file_name: opts.name ?? 'contacts.csv', data_base64: data },
});
const lines = (n: number) =>
  ['phone', ...Array.from({ length: n }, (_, i) => `+9665000${String(i).padStart(5, '0')}`)].join(
    '\n',
  );

describe('POST /crm/contact-imports (the file, parsed on the server)', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.keys.clear();
    switches(t, { contacts: true });
    importStore(t);
  });

  it('stores the parsed rows, answers the columns, the first row and the guessed mapping', async () => {
    const file = anImportFile().withBom().row({ name: 'مريم', phone: '0500000101' }).build();
    const res = await t.call(upload(b64(file)));
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      id: IMPORT_ID,
      status: 'uploaded',
      row_count: 1,
      samples: ['مريم', '0500000101', '', '', '', ''],
      summary: null,
    });
    expect(res.json().guesses.slice(0, 2)).toEqual([{ kind: 'name' }, { kind: 'phone' }]);
    expect(t.imports.create).toHaveBeenCalledWith(expect.objectContaining({ by: USERS.admin.id }));
  });

  it('accepts 5,000 rows and refuses 5,001 with 400 too_many_rows', async () => {
    expect((await t.call(upload(b64(lines(5000))))).statusCode).toBe(201);
    const res = await t.call(upload(b64(lines(5001))));
    expect([res.statusCode, res.json().code]).toEqual([400, 'too_many_rows']);
  });

  it('refuses a file one byte over 5 MB (400 file_too_large) yet takes a body over 1 MiB', async () => {
    const head = 'phone,note\n+966500000101,';
    const big = `${head}${'x'.repeat(CRM_IMPORT_MAX_BYTES + 1 - head.length)}`;
    const res = await t.call(upload(b64(big)));
    expect([res.statusCode, res.json().code]).toEqual([400, 'file_too_large']);
    const two = `phone,note\n+966500000101,${'x'.repeat(2 * 1024 * 1024)}\n`;
    expect((await t.call(upload(b64(two)))).statusCode).toBe(201);
  });

  it.each([
    ['a name not ending .csv', upload(b64('phone\n1'), { name: 'a.xlsx' }), 'validation_failed'],
    ['an empty file', upload(b64('phone\n')), 'empty_file'],
    ['a binary file', upload(b64(Buffer.from([0x70, 0x00, 0x0a, 0x31]))), 'not_csv'],
    ['61 columns', upload(b64(`${Array(61).fill('c').join(',')}\n1`)), 'too_many_columns'],
    ['broken base64', upload('@@@@'), 'not_csv'],
  ])('refuses %s with 400', async (_name, req, code) => {
    const res = await t.call(req);
    expect(res.statusCode).toBe(400);
    expect(res.json().code ?? res.json().message).toBe(code);
    expect(t.imports.create).not.toHaveBeenCalled();
  });

  it('needs contacts.import: sales are 403; a sales role holding it may', async () => {
    const file = b64(lines(1));
    expect((await t.call(upload(file, { token: 'sales' }))).statusCode).toBe(403);
    t.keys.set(USERS.sales.id, ['contacts.read', 'contacts.import']);
    expect((await t.call(upload(file, { token: 'sales' }))).statusCode).toBe(201);
  });
});
