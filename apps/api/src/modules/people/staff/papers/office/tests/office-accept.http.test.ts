import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { badRequest } from '@/common/http/errors';
import { papersApp, type PapersApp } from '@/modules/people/staff/papers/tests/staff-papers.fakes';
import { ID, paperRow, PATH } from '@/modules/people/staff/papers/tests/staff-papers.rows';

const OF = `/hr/staff/${ID.member}/papers`;

let t: PapersApp;
beforeAll(async () => {
  t = await papersApp();
});
afterAll(() => t.app.close());
beforeEach(() => t.reset());

describe('POST …/:paperId/accept', () => {
  const accept = (body: object, id: string = ID.paper) =>
    t.call({ method: 'POST', url: `${OF}/${id}/accept`, body });
  const REF = { memberId: ID.member, id: ID.paper };

  it.each([
    ['the day the person wrote stays', {}],
    ['another day', { valid_until: '2027-06-30' }],
    ['no day, in the place of the old paper', { valid_until: null, replaces: ID.foreign }],
  ])('accepts it: %s', async (_label, body) => {
    expect((await accept(body)).status).toBe(200);
    expect(t.papers.accept).toHaveBeenCalledExactlyOnceWith(REF, body, ID.admin);
    expect(t.audit.record.mock.calls[0]?.[0]).toMatchObject({ action: 'staff.paper_accept' });
  });

  it('answers whoever came second 409 and writes no line for them', async () => {
    t.papers.accept.mockResolvedValue(false);
    const late = { status: 409, body: { code: 'paper_not_waiting' } };
    expect(await accept({})).toMatchObject(late);
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('answers a paper of another member 404 and accepts nothing', async () => {
    const gone = { status: 404, body: { code: 'paper_not_found' } };
    expect(await accept({}, ID.foreign)).toMatchObject(gone);
    expect(t.papers.accept).not.toHaveBeenCalled();
  });

  it('passes on what the database refuses', async () => {
    t.papers.accept.mockRejectedValue(badRequest('paper_replaces_other'));
    expect(await accept({ replaces: ID.foreign })).toMatchObject({
      status: 400,
      body: { code: 'paper_replaces_other' },
    });
  });
});

describe('a paper somebody began to delete', () => {
  const accept = () =>
    t.call({ method: 'POST', url: `${OF}/${ID.paper}/accept`, body: { valid_until: null } });
  const begun = { accepted_at: null, removing_at: '2026-12-22T05:00:00+00:00' };

  it('is not accepted once its file is gone: 409, and nothing is written', async () => {
    t.papers.one.mockResolvedValue(paperRow(begun));
    t.storage.info.mockResolvedValue(null);
    expect(await accept()).toMatchObject({ status: 409, body: { code: 'paper_file_gone' } });
    expect(t.storage.info).toHaveBeenCalledExactlyOnceWith({ bucket: 'staff-papers', path: PATH });
    for (const asked of [t.papers.accept, t.audit.record]) expect(asked).not.toHaveBeenCalled();
  });

  it('is not accepted while the store does not answer', async () => {
    t.papers.one.mockResolvedValue(paperRow(begun));
    t.storage.info.mockRejectedValue(new Error('store down'));
    expect((await accept()).status).toBe(500);
    expect(t.papers.accept).not.toHaveBeenCalled();
  });

  it('is accepted when its file is still there', async () => {
    t.papers.one.mockResolvedValue(paperRow(begun));
    expect((await accept()).status).toBe(200);
    expect(t.papers.accept).toHaveBeenCalledOnce();
  });

  it('is the only one whose file is looked for', async () => {
    expect((await accept()).status).toBe(200);
    expect(t.storage.info).not.toHaveBeenCalled();
  });
});

describe('a member and somebody else’s paper', () => {
  it('finds no paper of `member` under another member', async () => {
    const under = `/hr/staff/${ID.other}/papers/${ID.paper}`;
    const calls = [
      { method: 'POST', url: `${under}/open` },
      { method: 'POST', url: `${under}/accept`, body: {} },
      { method: 'DELETE', url: `${under}?seen=accepted` },
    ] as const;
    for (const route of calls)
      expect(await t.call(route)).toMatchObject({ status: 404, body: { code: 'paper_not_found' } });
    for (const asked of [t.papers.accept, t.papers.hide, t.opens.write])
      expect(asked).not.toHaveBeenCalled();
    for (const asked of [t.storage.removeEverywhere, t.storage.signedDownload])
      expect(asked).not.toHaveBeenCalled();
  });
});
