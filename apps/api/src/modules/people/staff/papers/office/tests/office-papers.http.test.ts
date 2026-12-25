import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { papersApp, type PapersApp } from '@/modules/people/staff/papers/tests/staff-papers.fakes';
import {
  contractKind,
  FOREIGN_PATH,
  ID,
  identity,
  PATH,
} from '@/modules/people/staff/papers/tests/staff-papers.rows';

const OF = `/hr/staff/${ID.member}/papers`;
const PAPER = { kind_id: identity.id, path: PATH, title: 'جواز السفر', valid_until: '2027-06-30' };
const FILE = { path: PATH, mime: 'application/pdf', size: 1000 };
const STORED = { bucket: 'staff-papers', path: PATH };

let t: PapersApp;
beforeAll(async () => {
  t = await papersApp();
});
afterAll(() => t.app.close());
beforeEach(() => t.reset());

const add = (body: object, url = OF) => t.call({ method: 'POST', url, body });
const refused = (code: string) => ({ status: 400, body: { code } });

describe('GET /hr/staff/:id/papers', () => {
  it('answers the papers and what is missing, with whether a copy stands', async () => {
    t.copies.ofPapers.mockResolvedValue(new Set([PATH]));
    const { status, body } = await t.call({ method: 'GET', url: OF });
    expect(status).toBe(200);
    expect(body.papers).toMatchObject([{ id: ID.paper, state: 'valid', backed_up: true }]);
    expect(body.kinds).toMatchObject([
      { key: 'contract', missing: true },
      { key: 'identity', missing: false },
    ]);
    expect(t.copies.ofPapers).toHaveBeenCalledTimes(1);
  });

  it('opens to whoever holds staff.papers without staff.read', async () => {
    t.holds('staff.papers');
    expect((await t.call({ method: 'GET', url: OF, token: 'person' })).status).toBe(200);
  });
});

describe('POST /hr/staff/:id/papers/upload-url', () => {
  const sign = (body: object) => t.call({ method: 'POST', url: `${OF}/upload-url`, body });

  it('signs a slot in the folder of this member', async () => {
    const { status, body } = await sign({ mime: 'image/png', size: 1000 });
    expect(status).toBe(200);
    expect(body.path).toMatch(new RegExp(`^${ID.member}/[0-9a-f-]{36}\\.png$`));
  });

  it.each([
    ['a kind of file nobody can check', { mime: 'text/html', size: 1000 }],
    ['a file over 10 MB', { mime: 'image/png', size: 10 * 1024 * 1024 + 1 }],
  ])('refuses %s before it signs', async (_label, file) => {
    expect((await sign(file)).status).toBe(400);
    expect(t.storage.signedUpload).not.toHaveBeenCalled();
  });
});

describe('POST /hr/staff/:id/papers', () => {
  it('adds an accepted paper that replaces the old one, by the content of the file', async () => {
    const { status, body } = await add({ ...PAPER, replaces: ID.foreign });
    expect(status).toBe(201);
    expect(body).toMatchObject({ id: ID.paper, backed_up: false });
    const { path: _, ...said } = PAPER;
    const paper = { ...said, replaces: ID.foreign, file: FILE };
    expect(t.papers.add).toHaveBeenCalledExactlyOnceWith(ID.member, paper, ID.admin);
    expect(t.push.notifyProfiles).not.toHaveBeenCalled();
  });

  it('writes who added it, and nothing of what the paper says', async () => {
    await add(PAPER);
    const [line] = t.audit.record.mock.calls[0] ?? [];
    expect(line).toMatchObject({ action: 'staff.paper_add', entityId: ID.member });
    expect(JSON.stringify(line)).not.toMatch(/جواز|2027|staff-papers|\.pdf/);
  });

  it('refuses the path of another member, and leaves that file alone', async () => {
    expect(await add({ ...PAPER, path: FOREIGN_PATH })).toMatchObject(
      refused('paper_not_uploaded'),
    );
    expect(t.papers.add).not.toHaveBeenCalled();
    expect(t.storage.removeEverywhere).not.toHaveBeenCalled();
  });

  it('refuses a page dressed as a PDF and removes it', async () => {
    t.storage.head.mockResolvedValue(new TextEncoder().encode('<html><body>'));
    expect(await add(PAPER)).toMatchObject(refused('paper_type'));
    expect(t.papers.add).not.toHaveBeenCalled();
    expect(t.storage.removeEverywhere).toHaveBeenCalledExactlyOnceWith(STORED);
  });

  it.each([
    ['that is not there', ID.nobody],
    ['that is switched off', identity.id],
  ])('refuses a kind %s and removes the file', async (_label, kind_id) => {
    t.rules.all.mockResolvedValue([{ ...identity, active: false }]);
    expect(await add({ ...PAPER, kind_id })).toMatchObject(refused('paper_kind_off'));
    expect(t.papers.add).not.toHaveBeenCalled();
    expect(t.storage.removeEverywhere).toHaveBeenCalledExactlyOnceWith(STORED);
  });

  it('refuses a contract paper a day of its own before it reads the file', async () => {
    const body = { ...PAPER, kind_id: contractKind.id, contract_id: ID.contract };
    expect((await add(body)).status).toBe(400);
    expect(t.storage.info).not.toHaveBeenCalled();
  });
});
