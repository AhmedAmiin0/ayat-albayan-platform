import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { papersApp, type PapersApp } from '@/modules/people/staff/papers/tests/staff-papers.fakes';
import { ID, identity, PATH } from '@/modules/people/staff/papers/tests/staff-papers.rows';

// A family's login opens by a code to the number of the family's record, which the office may
// change, so it reads and sends no papers, also where that login is on file (docs/83-hr.md §4).

const MINE = '/hr/me/papers';
const CALLS = [
  ['the list', { method: 'GET', url: MINE }],
  ['one paper', { method: 'POST', url: `${MINE}/${ID.paper}/open` }],
  [
    'a place for a file',
    { method: 'POST', url: `${MINE}/upload-url`, body: { mime: 'image/jpeg', size: 10 } },
  ],
  [
    'a new paper',
    { method: 'POST', url: MINE, body: { kind_id: identity.id, path: PATH, valid_until: null } },
  ],
] as const;

describe.each(['guardian', 'student'] as const)('a login on file with the role %s', (token) => {
  let t: PapersApp;
  beforeAll(async () => {
    t = await papersApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => t.reset());

  it.each(CALLS)('gets nothing from the own papers: %s', async (_name, call) => {
    const gone = { status: 404, body: { code: 'staff_not_found' } };
    expect(await t.call({ ...call, token })).toMatchObject(gone);
    expect(t.papers.ofMember).not.toHaveBeenCalled();
    expect(t.papers.send).not.toHaveBeenCalled();
    expect(t.opens.write).not.toHaveBeenCalled();
    expect(t.storage.signedDownload).not.toHaveBeenCalled();
  });
});
