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
  const remove = (query = '?seen=accepted') => t.call({ method: 'DELETE', url: `${ONE}${query}` });
  const nothingGone = () => {
    for (const asked of [t.storage.removeEverywhere, t.papers.hide, t.audit.record])
      expect(asked).not.toHaveBeenCalled();
  };

  it.each(['waiting', 'accepted'])(
    'claims the paper the page showed as %s, removes the file, then hides the row',
    async (seen) => {
      expect(await remove(`?seen=${seen}`)).toMatchObject({ status: 204, body: null });
      expect(t.papers.claim).toHaveBeenCalledExactlyOnceWith(REF, seen);
      expect(t.storage.removeEverywhere).toHaveBeenCalledExactlyOnceWith(STORED);
      expect(t.papers.hide).toHaveBeenCalledExactlyOnceWith(REF);
      const steps = [t.papers.claim, t.storage.removeEverywhere, t.papers.hide].map(orderOf);
      expect(steps).toEqual(steps.toSorted((a, b) => a - b));
      expect(t.audit.record.mock.calls[0]?.[0]).toMatchObject({ action: 'staff.paper_delete' });
    },
  );

  it('keeps a paper somebody accepted while the page still showed it as waiting', async () => {
    t.papers.claim.mockResolvedValue(false);
    const late = { status: 409, body: { code: 'paper_not_waiting' } };
    expect(await remove('?seen=waiting')).toMatchObject(late);
    nothingGone();
  });

  it('answers a paper that is deleted already 404, not 409', async () => {
    t.papers.claim.mockResolvedValue(false);
    t.papers.one.mockResolvedValue(null);
    const gone = { status: 404, body: { code: 'paper_not_found' } };
    expect(await remove('?seen=waiting')).toMatchObject(gone);
    nothingGone();
  });

  it.each(['', '?seen=ended'])('must know what the page showed: «%s» is 400', async (query) => {
    expect((await remove(query)).status).toBe(400);
    expect(t.papers.claim).not.toHaveBeenCalled();
    nothingGone();
  });

  it('leaves the row and writes no line when the file did not go', async () => {
    t.storage.removeEverywhere.mockRejectedValue(new Error('store down'));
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
