import { beforeEach, describe, expect, it } from 'vitest';
import {
  ID,
  identity,
  paperRow,
  PATH,
  person,
  ruleOf,
} from '@/modules/people/staff/papers/tests/staff-papers.rows';
import { contractPaper, papersView } from './staff-papers-view.fakes';

let { view, papers, kinds } = papersView();
beforeEach(() => {
  ({ view, papers, kinds } = papersView());
});

const statesOf = async () =>
  (await view.office(person())).papers.map(({ state, days_left }) => [state, days_left]);

describe('StaffPapersView: how a paper stands', () => {
  it.each([
    ['without a last day', {}, ['valid', null]],
    ['long before its first reminder', { valid_until: '2027-12-22' }, ['valid', 365]],
    ['inside its reminder days', { valid_until: '2027-01-02' }, ['ending', 11]],
    ['on its last day', { valid_until: '2026-12-22' }, ['ending', 0]],
    ['the day after', { valid_until: '2026-12-21' }, ['ended', -1]],
    [
      'sent and not accepted, whatever day it has',
      { valid_until: '2026-12-21', accepted_at: null },
      ['waiting', null],
    ],
  ])('%s', async (_label, row, expected) => {
    papers.ofMember.mockResolvedValue([paperRow(row)]);
    expect(await statesOf()).toEqual([expected]);
  });

  it('a contract paper ends with its contract', async () => {
    papers.ofMember.mockResolvedValue([contractPaper('2027-01-21')]);
    const [paper] = (await view.office(person())).papers;
    expect(paper).toMatchObject({
      ...{ contract_id: ID.contract, valid_until: '2027-01-21' },
      ...{ state: 'ending', days_left: 30 },
    });
  });

  it('never says where the file is', async () => {
    papers.ofMember.mockResolvedValue([paperRow()]);
    const answer = JSON.stringify([await view.office(person()), await view.own(person())]);
    expect(answer).not.toContain(PATH);
  });
});

describe('StaffPapersView: which kinds are asked for', () => {
  const kindsOf = async (row = person()) =>
    (await view.office(row)).kinds.map(({ key, missing }) => [key, missing]);

  it('misses a required kind until a paper of it is accepted', async () => {
    papers.ofMember.mockResolvedValue([paperRow({ accepted_at: null })]);
    expect(await kindsOf()).toEqual([
      ['contract', true],
      ['identity', true],
    ]);
    papers.ofMember.mockResolvedValue([paperRow({ valid_until: '2020-01-01' })]);
    expect(await kindsOf()).toEqual([
      ['contract', true],
      ['identity', false],
    ]);
  });

  it('asks a kind for people abroad only of them', async () => {
    const keys = (await kindsOf(person({ lives_abroad: true }))).map(([key]) => key);
    expect(keys).toContain('residence');
    expect((await kindsOf(person({ lives_abroad: null }))).map(([key]) => key)).not.toContain(
      'residence',
    );
  });

  it('asks nothing of a kind that is switched off, nor of who has left', async () => {
    kinds.all.mockResolvedValue([ruleOf({ ...identity, active: false })]);
    expect(await kindsOf()).toEqual([]);
    kinds.all.mockResolvedValue([ruleOf(identity)]);
    expect(await kindsOf(person({ ended_on: '2026-12-21' }))).toEqual([['identity', false]]);
  });
});
