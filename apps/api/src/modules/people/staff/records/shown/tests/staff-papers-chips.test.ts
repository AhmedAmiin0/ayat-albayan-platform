import { aPaperKind } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { StaffPapersChips } from '@/modules/people/staff/records/shown/staff-papers-chips';
import type { StaffKindsRepo, StaffPeopleRepo } from '@/modules/people/staff/records/store';
import { facts, ID } from '@/modules/people/staff/records/tests/staff-records.rows';

const CLOCK = { now: new Date('2026-12-22T09:00:00.000Z'), tz: 'Asia/Riyadh' };
const IDENTITY = aPaperKind('identity').build();
const paper = (valid_until: string | null) => ({
  ...{ kind_id: IDENTITY.id, contract_id: null, valid_until },
  accepted_at: '2026-01-04T08:00:00+00:00',
});

function chipsWith(found: ReturnType<typeof facts>[], asked = [IDENTITY]) {
  const people = { facts: vi.fn(async () => found) };
  const kinds = { all: vi.fn(async () => asked) };
  const chips = new StaffPapersChips(
    people as unknown as StaffPeopleRepo,
    kinds as unknown as StaffKindsRepo,
  );
  return { chips, people, kinds };
}

describe('the state of papers of several people', () => {
  it('is told for each person asked, from one read of the facts and one of the kinds', async () => {
    const { chips, people, kinds } = chipsWith([
      facts(ID.member, { papers: [paper('2026-12-28')] }),
      facts(ID.other),
    ]);
    const states = await chips.of([ID.member, ID.other], CLOCK);
    expect(states.get(ID.member)).toMatchObject({ state: 'ending', days_left: 6 });
    expect(states.get(ID.other)).toEqual({ state: 'missing', count: 1 });
    const ask = { leader: null, ids: [ID.member, ID.other] };
    expect(people.facts.mock.calls).toEqual([[ask, CLOCK]]);
    expect(kinds.all).toHaveBeenCalledOnce();
  });

  it('asks nothing for nobody', async () => {
    const { chips, people, kinds } = chipsWith([]);
    expect((await chips.of([], CLOCK)).size).toBe(0);
    expect(people.facts).not.toHaveBeenCalled();
    expect(kinds.all).not.toHaveBeenCalled();
  });

  it('is told for everybody working, or for one leader’s people', async () => {
    const { chips, people } = chipsWith([facts(ID.member)]);
    expect([...(await chips.ofWorking(ID.leader, CLOCK)).keys()]).toEqual([ID.member]);
    expect(people.facts).toHaveBeenCalledWith({ leader: ID.leader, ids: null }, CLOCK);
  });

  it('counts a missing contract for the office, and not for the person', async () => {
    const asked = [aPaperKind('contract').build(), IDENTITY];
    const { chips, people } = chipsWith([facts(ID.member)], asked);
    const office = await chips.of([ID.member], CLOCK);
    expect(office.get(ID.member)).toEqual({ state: 'missing', count: 2 });
    expect(await chips.own(ID.member, CLOCK)).toEqual({ state: 'missing', count: 1 });
    expect(people.facts).toHaveBeenLastCalledWith({ leader: null, ids: [ID.member] }, CLOCK);
  });
});
