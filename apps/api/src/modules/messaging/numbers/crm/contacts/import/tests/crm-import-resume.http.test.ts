import { anImportFile } from '@ab/shared/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmContactsApp,
  switches,
  USERS,
  type CrmContactsApp,
} from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.fakes';
import { TAG } from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.rows';
import { IMPORT_ID, importStore } from './import-store.fake';

const URL = `/crm/contact-imports/${IMPORT_ID}`;
const TEACHER = '+966500000109';
const FILE = anImportFile()
  .row({ name: 'أ', phone: '+966500000101' })
  .row({ name: 'معلم', phone: TEACHER })
  .row({ name: 'ب', phone: '+966500000102' })
  .build();
const MAPPING = [
  ...[{ kind: 'name' }, { kind: 'phone' }, { kind: 'instagram' }, { kind: 'messenger' }],
  ...[{ kind: 'tags' }, { kind: 'note' }],
];

describe('the import: teacher-only rows, the typed tag, a failed run continued', () => {
  let t: CrmContactsApp;
  let store: ReturnType<typeof importStore>;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(async () => {
    vi.resetAllMocks();
    switches(t, { contacts: true });
    store = importStore(t, { refused: new Set([TEACHER]) });
    const data_base64 = Buffer.from(FILE).toString('base64');
    await t.call({
      method: 'POST',
      url: '/crm/contact-imports',
      body: { file_name: 'a.csv', data_base64 },
    });
  });

  const preview = (body: object = { mapping: MAPPING }) =>
    t.call({ method: 'PUT', url: URL, body });
  const run = () => t.call({ method: 'POST', url: `${URL}/run` });

  it('skips a teacher-only row in the preview and the run alike (review 2.7)', async () => {
    const summary = (await preview()).json().summary;
    expect(summary).toMatchObject({ created: 2, skipped: 1 });
    expect((await run()).json().totals).toEqual(summary);
    expect(store.state.rows.find((r) => r.row_no === 2)).toMatchObject({
      state: 'skipped',
      reason: 'teacher_only',
    });
  });

  it('takes a typed tag name, finds or makes it in the run, never with a tag id (2.15)', async () => {
    const both = await preview({ mapping: MAPPING, tag_id: TAG, tag_name: 'مهتم' });
    expect(both.statusCode).toBe(400);
    expect((await preview({ mapping: MAPPING, tag_name: ' مهتم ' })).statusCode).toBe(200);
    t.imports.tags.mockResolvedValue(new Map([['مهتم', TAG]]));
    await run();
    expect(t.imports.tags).toHaveBeenCalledWith(['مهتم'], USERS.admin.id);
    const rows = t.imports.apply.mock.calls.flatMap((c) => c[0].rows);
    expect(rows).toEqual([1, 2, 3].map(() => expect.objectContaining({ tag_ids: [TAG] })));
  });

  it('a failed run reports its totals and continues with the rows still pending (2.12)', async () => {
    await preview();
    t.imports.apply.mockRejectedValueOnce(new Error('lost'));
    const failed = await run();
    expect(failed.json()).toMatchObject({ status: 'failed', totals: { created: 0, invalid: 0 } });
    expect(t.imports.finish).toHaveBeenCalledWith(IMPORT_ID, 'failed');
    const resumed = await run();
    expect(resumed.json()).toMatchObject({
      status: 'finished',
      totals: { created: 2, skipped: 1 },
    });
    expect(store.created).toEqual(['+966500000101', '+966500000102']);
  });
});
