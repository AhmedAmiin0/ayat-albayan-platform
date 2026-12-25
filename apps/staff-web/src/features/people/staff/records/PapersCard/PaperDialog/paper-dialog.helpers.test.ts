import type { StaffPapers } from '@ab/shared';
import { aContract, aPaper } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { KINDS } from '@/features/people/staff/testing/file-host';
import { shownValues, startOf } from './paper-dialog.helpers';

const [CONTRACT, IDENTITY, IJAZAH] = KINDS.map(({ id }) => id);
const idOf = (n: number) => `f2000000-0000-4000-8000-00000000000${String(n)}`;
const running = aContract().fixed('2026-01-04', '2027-01-03').endingIn(12).build();
const ended = aContract().named('f1000000-0000-4000-8000-000000000002').ended(400).build();
const ending = aPaper().named(idOf(1)).until('2027-01-20', 15).build();

const choices = (papers: StaffPapers['papers'], kinds = KINDS) => ({
  list: { papers, kinds },
  kinds,
  contracts: [running, ended],
});
const opened = (at: ReturnType<typeof choices>, kindId: string | null = null) =>
  startOf(at, kindId);

describe('the kind a new paper starts with', () => {
  it('is the one asked for, else the first that is missing', () => {
    expect(opened(choices([]), IDENTITY).kind_id).toBe(IDENTITY);
    expect(opened(choices([])).kind_id).toBe(IJAZAH);
  });

  it('is never one that is not offered', () => {
    const offered = KINDS.filter(({ id }) => id !== CONTRACT);
    expect(opened(choices([], offered), CONTRACT).kind_id).toBe(IJAZAH);
  });
});

describe('what the form shows is what it sends', () => {
  it('a kind or a contract that is gone meanwhile gives way to one that is offered', () => {
    const values = { ...opened(choices([]), CONTRACT), contract_id: idOf(9) };
    const left = choices(
      [],
      KINDS.filter(({ id }) => id !== CONTRACT),
    );
    expect(shownValues(left, values)).toMatchObject({ kind_id: IJAZAH, contract_id: running.id });
  });

  it('an older paper that is gone meanwhile is no choice any more', () => {
    const values = { ...opened(choices([ending]), IDENTITY), replaces: idOf(8) };
    expect(shownValues(choices([ending]), values).replaces).toBe(ending.id);
    expect(shownValues(choices([]), values).replaces).toBe('');
  });
});

describe('the older paper that is chosen beforehand', () => {
  const replaced = (papers: StaffPapers['papers'], kindId = IDENTITY) =>
    shownValues(choices(papers), opened(choices(papers), kindId ?? null)).replaces;

  it('is the only one of its kind while it runs out', () => {
    expect(replaced([ending])).toBe(ending.id);
    expect(replaced([aPaper().until('2031-05-18', 1600).valid().build()])).toBe('');
    expect(replaced([ending, aPaper().named(idOf(2)).build()])).toBe('');
  });

  it('for a contract is the only one of the same contract', () => {
    const own = aPaper().named(idOf(3)).forContract(running).build();
    const other = aPaper().named(idOf(4)).forContract(ended).build();
    expect(replaced([other], CONTRACT)).toBe('');
    expect(replaced([own, other], CONTRACT)).toBe(own.id);
  });

  it('gives way to what was chosen by hand, also to none', () => {
    const values = opened(choices([ending]), IDENTITY);
    expect(shownValues(choices([ending]), { ...values, replaces: '' }).replaces).toBe('');
  });
});
