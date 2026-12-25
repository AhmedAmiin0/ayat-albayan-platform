import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { papersApp, type PapersApp } from '@/modules/people/staff/papers/tests/staff-papers.fakes';
import { ID, PATH } from '@/modules/people/staff/papers/tests/staff-papers.rows';

const ONE = `/hr/staff/${ID.member}/papers/${ID.paper}`;
const STORED = { bucket: 'staff-papers', path: PATH };
const REF = { memberId: ID.member, id: ID.paper };

let t: PapersApp;
beforeAll(async () => {
  t = await papersApp();
});
afterAll(() => t.app.close());
beforeEach(() => t.reset());

const orderOf = (mock: { mock: { invocationCallOrder: number[] } }) =>
  mock.mock.invocationCallOrder[0] ?? Number.NaN;

describe('DELETE /hr/staff/:id/papers/:paperId', () => {
  const remove = () => t.call({ method: 'DELETE', url: ONE });

  it('removes the file first, then hides the row', async () => {
    expect(await remove()).toMatchObject({ status: 204, body: null });
    expect(t.storage.remove).toHaveBeenCalledExactlyOnceWith(STORED);
    expect(t.papers.hide).toHaveBeenCalledExactlyOnceWith(REF);
    expect(orderOf(t.storage.remove)).toBeLessThan(orderOf(t.papers.hide));
    expect(t.audit.record.mock.calls[0]?.[0]).toMatchObject({ action: 'staff.paper_delete' });
  });

  it('leaves the row and writes no line when the file did not go', async () => {
    t.storage.remove.mockRejectedValue(new Error('store down'));
    expect((await remove()).status).toBe(500);
    expect(t.papers.hide).not.toHaveBeenCalled();
    expect(t.audit.record).not.toHaveBeenCalled();
  });
});

describe('POST /hr/staff/:id/papers/:paperId/open', () => {
  const open = () => t.call({ method: 'POST', url: `${ONE}/open` });

  it('writes who opened it, then answers an address of 60 seconds nobody keeps', async () => {
    const { status, body, cache } = await open();
    expect([status, body, cache]).toEqual([200, { url: 'https://files.test/get' }, 'no-store']);
    const line = { memberId: ID.member, paperId: ID.paper, openedBy: ID.admin };
    expect(t.opens.write).toHaveBeenCalledExactlyOnceWith(line);
    const link = { ...STORED, seconds: 60, noStore: true };
    expect(t.storage.signedDownload).toHaveBeenCalledExactlyOnceWith(link);
    expect(orderOf(t.opens.write)).toBeLessThan(orderOf(t.storage.signedDownload));
  });

  it('gives no address when the line is not written', async () => {
    t.opens.write.mockRejectedValue(new Error('db down'));
    const { status, body } = await open();
    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain('files.test');
    expect(t.storage.signedDownload).not.toHaveBeenCalled();
  });
});
