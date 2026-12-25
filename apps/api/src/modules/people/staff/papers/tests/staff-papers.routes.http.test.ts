import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { papersApp, type PapersApp } from './staff-papers.fakes';
import { ID, identity, PATH } from './staff-papers.rows';

const OF = `/hr/staff/${ID.member}/papers`;
const ONE = `${OF}/${ID.paper}`;
const MINE = '/hr/me/papers';
const FILE = { mime: 'application/pdf', size: 1000 };
const PAPER = { kind_id: identity.id, path: PATH };
const { id: _, key: _key, position: _at, active: _on, ...KIND } = identity;

const OFFICE = [
  { method: 'GET', url: OF },
  { method: 'POST', url: `${OF}/upload-url`, body: FILE },
  { method: 'POST', url: OF, body: PAPER },
  { method: 'POST', url: `${ONE}/accept`, body: {} },
  { method: 'DELETE', url: `${ONE}?seen=accepted` },
  { method: 'POST', url: `${ONE}/open` },
] as const;
const OWN = [
  { method: 'GET', url: MINE },
  { method: 'POST', url: `${MINE}/upload-url`, body: FILE },
  { method: 'POST', url: MINE, body: PAPER },
  { method: 'POST', url: `${MINE}/${ID.paper}/open` },
] as const;
const KINDS = [
  { method: 'GET', url: '/hr/paper-kinds' },
  { method: 'POST', url: '/hr/paper-kinds', body: KIND },
  { method: 'PATCH', url: `/hr/paper-kinds/${identity.id}`, body: { active: false } },
] as const;

describe('every route of the papers', () => {
  let t: PapersApp;
  beforeAll(async () => {
    t = await papersApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => t.reset());

  const nothingAsked = () => {
    const { people, rules, papers, opens, kinds, notices, storage, copies, push, audit } = t;
    for (const mocks of [people, rules, papers, opens, kinds, notices])
      for (const asked of Object.values(mocks)) expect(asked).not.toHaveBeenCalled();
    for (const mocks of [storage, copies, push, audit])
      for (const asked of Object.values(mocks)) expect(asked).not.toHaveBeenCalled();
  };

  it.each([...OFFICE, ...OWN, ...KINDS])(
    '$method $url is 404 with the part off, and asks nothing',
    async (route) => {
      t.reset(false);
      expect(await t.call(route)).toMatchObject({ status: 404, body: { code: 'hr_part_off' } });
      nothingAsked();
    },
  );

  it.each([...OFFICE, ...KINDS])(
    '$method $url is closed to a person without a key, even for their own file',
    async (route) => {
      expect((await t.call({ ...route, token: 'person' })).status).toBe(403);
      nothingAsked();
    },
  );

  it.each(OFFICE)('$method $url is closed to staff.read alone', async (route) => {
    t.holds('staff.read');
    expect((await t.call({ ...route, token: 'person' })).status).toBe(403);
    nothingAsked();
  });

  it.each(OFFICE)('$method $url answers an unknown member 404', async (route) => {
    const url = route.url.replace(ID.member, ID.nobody);
    const gone = { status: 404, body: { code: 'staff_not_found' } };
    expect(await t.call({ ...route, url })).toMatchObject(gone);
    expect(t.storage.signedUpload).not.toHaveBeenCalled();
    expect(t.storage.removeEverywhere).not.toHaveBeenCalled();
  });

  it.each(OWN)('$method $url answers a login that is not staff 404', async (route) => {
    const gone = { status: 404, body: { code: 'staff_not_found' } };
    expect(await t.call({ ...route, token: 'admin' })).toMatchObject(gone);
    expect(t.papers.one).not.toHaveBeenCalled();
    expect(t.storage.signedUpload).not.toHaveBeenCalled();
  });
});
