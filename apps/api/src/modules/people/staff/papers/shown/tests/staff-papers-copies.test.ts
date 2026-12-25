import { beforeEach, describe, expect, it } from 'vitest';
import { ID, paperRow, PATH, person } from '@/modules/people/staff/papers/tests/staff-papers.rows';
import { contractPaper, papersView } from './staff-papers-view.fakes';

const REF = { memberId: ID.member, id: ID.paper };

let { view, papers, copies } = papersView();
beforeEach(() => {
  ({ view, papers, copies } = papersView());
});

describe('StaffPapersView: whether a copy stands on Google Drive', () => {
  it('asks once for all papers, by the key without a marker and when each came', async () => {
    const second = `${ID.member}/22222222-2222-4222-8222-222222222222.pdf`;
    papers.ofMember.mockResolvedValue([
      paperRow({ path: `minio:${PATH}` }),
      paperRow({ id: ID.foreign, path: second }),
    ]);
    copies.among.mockResolvedValue(new Set([PATH]));
    const { papers: shown } = await view.office(person());
    expect(shown.map(({ id, backed_up }) => [id, backed_up])).toEqual([
      [ID.paper, true],
      [ID.foreign, false],
    ]);
    const { created_at: added_at } = paperRow();
    const files = [PATH, second].map((key) => ({ key, added_at }));
    const asked = { bucket: 'staff-papers', files };
    expect(copies.among).toHaveBeenCalledExactlyOnceWith(asked);
  });

  it('says it of one paper too', async () => {
    papers.one.mockResolvedValue(paperRow());
    copies.among.mockResolvedValue(new Set([PATH]));
    expect(await view.officeOne(REF)).toMatchObject({ id: ID.paper, backed_up: true });
  });

  it('never tells the person themselves, nor asks', async () => {
    papers.ofMember.mockResolvedValue([paperRow()]);
    papers.one.mockResolvedValue(paperRow());
    const own = [...(await view.own(person())).papers, await view.ownOne(REF)];
    expect(own).toHaveLength(2);
    for (const paper of own) expect(paper).not.toHaveProperty('backed_up');
    expect(copies.among).not.toHaveBeenCalled();
  });
});

describe('StaffPapersView: the own answer', () => {
  it('leaves out the kind only the office adds, and keeps such a paper', async () => {
    papers.ofMember.mockResolvedValue([contractPaper(null)]);
    const own = await view.own(person());
    expect(own.kinds.map(({ key }) => key)).toEqual(['identity']);
    expect(own.papers.map(({ kind }) => kind.key)).toEqual(['contract']);
  });

  it('answers 404 for a paper that is not this member’s', async () => {
    papers.one.mockResolvedValue(null);
    const gone = { status: 404, response: { code: 'paper_not_found' } };
    await expect(view.ownOne(REF)).rejects.toMatchObject(gone);
    await expect(view.officeOne(REF)).rejects.toMatchObject(gone);
  });
});
