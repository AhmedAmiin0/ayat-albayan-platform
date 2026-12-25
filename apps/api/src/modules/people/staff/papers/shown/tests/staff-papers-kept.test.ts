import { beforeEach, describe, expect, it } from 'vitest';
import {
  ID,
  paperRow,
  PATH,
  person,
  residence,
} from '@/modules/people/staff/papers/tests/staff-papers.rows';
import { contractPaper, papersView } from './staff-papers-view.fakes';

// Today is 22 December 2026. An identity paper is kept 12 months, a contract 60.
const PAST = person({ ended_on: '2025-12-21' });
const LAST_KEPT_DAY = person({ ended_on: '2025-12-22' });
const OLD_PATH = `${ID.member}/22222222-2222-4222-8222-222222222222.pdf`;
const old = paperRow({ id: ID.foreign, path: OLD_PATH });

let { view, papers, copies } = papersView();
beforeEach(() => {
  ({ view, papers, copies } = papersView());
  papers.ofMember.mockResolvedValue([paperRow()]);
  papers.replacedOf.mockResolvedValue([old]);
});

describe('StaffPapersView: papers past their keep time', () => {
  it('marks them for the office, and gives the replaced ones that are past it too', async () => {
    const waiting = paperRow({ accepted_at: null });
    papers.ofMember.mockResolvedValue([paperRow(), waiting, contractPaper(null)]);
    const shown = await view.office(PAST);
    expect(shown.papers.map((paper) => paper.past_keep)).toEqual([true, true, undefined]);
    expect(shown.replaced).toMatchObject([{ id: ID.foreign, past_keep: true, backed_up: false }]);
    expect(papers.replacedOf).toHaveBeenCalledExactlyOnceWith(ID.member);
  });

  it('gives only those replaced ones whose own kind is past its time', async () => {
    papers.replacedOf.mockResolvedValue([contractPaper(null), old]);
    const { replaced } = await view.office(PAST);
    expect(replaced?.map(({ id }) => id)).toEqual([ID.foreign]);
  });

  it('asks once for the copies of all of them', async () => {
    copies.among.mockResolvedValue(new Set([OLD_PATH]));
    const { replaced } = await view.office(PAST);
    expect(replaced).toMatchObject([{ backed_up: true }]);
    const [ask] = copies.among.mock.calls.flat();
    expect(copies.among).toHaveBeenCalledOnce();
    expect(ask?.files.map(({ key }) => key)).toEqual([PATH, OLD_PATH]);
  });

  it('says nothing of it on the last day they are kept', async () => {
    const shown = await view.office(LAST_KEPT_DAY);
    expect(shown.papers[0]).not.toHaveProperty('past_keep');
    expect(shown).not.toHaveProperty('replaced');
  });

  it('never of somebody who still works, whose replaced papers are not even read', async () => {
    const forgotten = { ...residence, keep_months: 0 };
    papers.ofMember.mockResolvedValue([paperRow({ kind_id: residence.id, kind: forgotten })]);
    for (const ended_on of [null, '2026-12-22']) {
      const shown = await view.office(person({ ended_on }));
      expect(shown.papers[0]).not.toHaveProperty('past_keep');
      expect(shown).not.toHaveProperty('replaced');
    }
    expect(papers.replacedOf).not.toHaveBeenCalled();
  });

  it('never tells the person themselves', async () => {
    const own = await view.own(PAST);
    expect(own.papers[0]).not.toHaveProperty('past_keep');
    expect(own).not.toHaveProperty('replaced');
    expect(papers.replacedOf).not.toHaveBeenCalled();
  });
});
