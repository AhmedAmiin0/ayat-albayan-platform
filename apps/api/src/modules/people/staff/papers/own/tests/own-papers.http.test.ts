import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { papersApp, type PapersApp } from '@/modules/people/staff/papers/tests/staff-papers.fakes';
import {
  contractKind,
  FOREIGN_PATH,
  ID,
  identity,
  paperRow,
  PATH,
} from '@/modules/people/staff/papers/tests/staff-papers.rows';

const MINE = '/hr/me/papers';
const PAPER = { kind_id: identity.id, path: PATH, valid_until: '2027-06-30' };
const FILE = { path: PATH, mime: 'application/pdf', size: 1000 };
const STORED = { bucket: 'staff-papers', path: PATH };

let t: PapersApp;
beforeAll(async () => {
  t = await papersApp();
});
afterAll(() => t.app.close());
beforeEach(() => t.reset());

const send = (body: object) => t.call({ method: 'POST', url: MINE, body, token: 'person' });

describe('GET /hr/me/papers', () => {
  it('answers the caller’s own papers and says nothing about copies', async () => {
    const { status, body } = await t.call({ method: 'GET', url: MINE, token: 'person' });
    expect(status).toBe(200);
    expect(body.papers).toMatchObject([{ id: ID.paper, state: 'valid' }]);
    expect(body.papers[0]).not.toHaveProperty('backed_up');
    expect(body.kinds.map(({ key }: { key: string }) => key)).toEqual(['identity']);
    expect(t.papers.ofMember).toHaveBeenCalledExactlyOnceWith(ID.member);
    expect(t.copies.ofPapers).not.toHaveBeenCalled();
  });
});

describe('POST /hr/me/papers', () => {
  beforeEach(() => {
    t.papers.one.mockResolvedValue(paperRow({ accepted_at: null }));
    t.notices.holders.mockResolvedValue([ID.admin]);
  });

  it('signs a slot in the caller’s own folder', async () => {
    const body = { mime: 'image/jpeg', size: 1000 };
    const slot = await t.call({ method: 'POST', url: `${MINE}/upload-url`, body, token: 'person' });
    expect(slot.status).toBe(200);
    expect(slot.body.path).toMatch(new RegExp(`^${ID.member}/`));
  });

  it('keeps the paper waiting and tells the holders of staff.papers', async () => {
    const { status, body } = await send(PAPER);
    expect([status, body.state]).toEqual([201, 'waiting']);
    expect(body).not.toHaveProperty('backed_up');
    const paper = { kind_id: identity.id, valid_until: '2027-06-30', file: FILE };
    expect(t.papers.send).toHaveBeenCalledExactlyOnceWith(ID.member, paper, ID.login);
    expect(t.push.notifyProfiles).toHaveBeenCalledTimes(1);
    expect(t.audit.record.mock.calls[0]?.[0]).toMatchObject({ action: 'staff.paper_send' });
  });

  it('replaces nothing, chooses no contract and accepts nothing, whatever the body says', async () => {
    const more = { replaces: ID.foreign, contract_id: ID.contract, accepted_at: '2026-01-01' };
    await send({ ...PAPER, ...more });
    const [, paper] = t.papers.send.mock.calls[0] ?? [];
    expect(Object.keys(paper ?? {}).toSorted()).toEqual(['file', 'kind_id', 'valid_until']);
    expect(t.papers.add).not.toHaveBeenCalled();
    expect(t.papers.accept).not.toHaveBeenCalled();
  });

  it('refuses the kind only the office adds, and removes the file', async () => {
    const refused = { status: 400, body: { code: 'paper_kind_office' } };
    expect(await send({ ...PAPER, kind_id: contractKind.id })).toMatchObject(refused);
    expect(t.papers.send).not.toHaveBeenCalled();
    expect(t.push.notifyProfiles).not.toHaveBeenCalled();
    expect(t.storage.removeEverywhere).toHaveBeenCalledExactlyOnceWith(STORED);
  });

  it('refuses the path of somebody else and leaves their file alone', async () => {
    const refused = { status: 400, body: { code: 'paper_not_uploaded' } };
    expect(await send({ ...PAPER, path: FOREIGN_PATH })).toMatchObject(refused);
    expect(t.papers.send).not.toHaveBeenCalled();
    expect(t.storage.removeEverywhere).not.toHaveBeenCalled();
  });

  it('takes the paper even when nobody can be told', async () => {
    t.notices.holders.mockRejectedValue(new Error('db down'));
    expect((await send(PAPER)).status).toBe(201);
  });
});

describe('POST /hr/me/papers/:paperId/open', () => {
  const open = (id: string) =>
    t.call({ method: 'POST', url: `${MINE}/${id}/open`, token: 'person' });

  it('writes the line for the own paper too, then gives the address', async () => {
    const { status, body, cache } = await open(ID.paper);
    expect([status, body, cache]).toEqual([200, { url: 'https://files.test/get' }, 'no-store']);
    const line = { memberId: ID.member, paperId: ID.paper, openedBy: ID.login };
    expect(t.opens.write).toHaveBeenCalledExactlyOnceWith(line);
  });

  it('answers a paper of somebody else 404 and opens nothing', async () => {
    const gone = { status: 404, body: { code: 'paper_not_found' } };
    expect(await open(ID.foreign)).toMatchObject(gone);
    expect(t.opens.write).not.toHaveBeenCalled();
    expect(t.storage.signedDownload).not.toHaveBeenCalled();
  });
});
