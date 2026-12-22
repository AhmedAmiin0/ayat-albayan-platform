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
const KNOWN = '+966500000102';
// Two new people, one the platform knows, one repeat of the first, two held back.
const FILE = anImportFile()
  .row({ name: 'أ', phone: '+966500000101', tags: 'جديد، VIP' })
  .row({ name: 'ب', phone: KNOWN })
  .row({ name: 'ج', instagram: '@Someone' })
  .row({ name: 'أ', phone: '0500000101' })
  .row({ name: 'د', phone: '9.66551E+11' })
  .row({ name: 'هـ' })
  .build();
const MAPPING = [
  ...[{ kind: 'name' }, { kind: 'phone' }, { kind: 'instagram' }, { kind: 'messenger' }],
  ...[{ kind: 'tags' }, { kind: 'note' }],
];

describe('PUT /crm/contact-imports/:id (preview) and POST …/run', () => {
  let t: CrmContactsApp;
  let store: ReturnType<typeof importStore>;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(async () => {
    vi.resetAllMocks();
    t.keys.clear();
    switches(t, { contacts: true });
    store = importStore(t, { known: new Set([KNOWN]) });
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

  it('the preview counts what would happen and writes nothing but its choices', async () => {
    const res = await preview();
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      status: 'previewed',
      summary: {
        ...{ rows: 6, created: 2, existing: 1, skipped: 0, invalid: 2, repeated: 1 },
        no_phone: 1,
      },
      totals: null,
    });
    expect(t.imports.apply).not.toHaveBeenCalled();
    expect(t.importRows.hold).not.toHaveBeenCalled();
    expect(t.writes.create).not.toHaveBeenCalled();
    expect(t.imports.tags).not.toHaveBeenCalled();
  });

  it('the run reports the same numbers as the preview on the same data', async () => {
    const summary = (await preview()).json().summary;
    t.imports.tags.mockImplementation(
      async (names: readonly string[]) => new Map(names.map((n) => [n, TAG])),
    );
    const res = await run();
    expect(res.statusCode).toBe(202);
    expect(res.json()).toMatchObject({ status: 'finished', totals: summary });
    expect(t.imports.tags).toHaveBeenCalledWith(['جديد', 'VIP'], USERS.admin.id);
    expect(t.imports.match).toHaveBeenCalledWith(expect.objectContaining({ by: USERS.admin.id }));
    expect(t.imports.apply).toHaveBeenCalledWith(
      expect.objectContaining({ by: USERS.admin.id, id: IMPORT_ID }),
    );
  });

  it('a double click or a second run adds nothing twice', async () => {
    await preview();
    const [first, second] = await Promise.all([run(), run()]);
    expect([first.statusCode, second.statusCode]).toEqual([202, 202]);
    await run();
    expect(store.created).toEqual(['+966500000101', 'row 3']);
    expect(t.imports.finish).toHaveBeenCalledTimes(1);
  });

  it('the rule «skip» counts known people as existing, in the preview and the run', async () => {
    const summary = (await preview({ mapping: MAPPING, rule: 'skip' })).json().summary;
    expect(summary).toMatchObject({ existing: 1, skipped: 0 });
    expect((await run()).json().totals).toEqual(summary);
  });

  it('a run before any preview is 409 import_not_previewed; a preview after the run 409', async () => {
    expect((await run()).json().code).toBe('import_not_previewed');
    await preview();
    await run();
    const res = await preview();
    expect([res.statusCode, res.json().code]).toEqual([409, 'import_started']);
  });

  it('the tag must exist and the owner be an enabled admin or salesperson', async () => {
    const tagged = await preview({ mapping: MAPPING, tag_id: TAG });
    expect([tagged.statusCode, tagged.json().code]).toEqual([404, 'tag_not_found']);
    const owner = { kind: 'profile', profile_id: USERS.teacher.id };
    const owned = await preview({ mapping: MAPPING, owner });
    expect([owned.statusCode, owned.json().code]).toEqual([400, 'invalid_assignee']);
  });

  it('only holders of contacts.import read or run an import; another importer may', async () => {
    expect((await t.call({ method: 'GET', url: URL, token: 'sales' })).statusCode).toBe(403);
    t.keys.set(USERS.sales.id, ['contacts.read', 'contacts.import']);
    const res = await t.call({ method: 'GET', url: URL, token: 'sales' });
    expect([res.statusCode, res.json().id]).toEqual([200, IMPORT_ID]);
  });
});
