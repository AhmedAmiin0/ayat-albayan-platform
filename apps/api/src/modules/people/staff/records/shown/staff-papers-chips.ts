import { ownPapersChip, papersChip, type AcademyClock, type PapersChip } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import {
  StaffKindsRepo,
  StaffPeopleRepo,
  type StaffFactsAsk,
} from '@/modules/people/staff/records/store';

type Chips = ReadonlyMap<string, PapersChip>;

/**
 * The one line for all papers of a person, for many people at once: the list, its filter and its
 * count all come from papersChip, so they can never disagree.
 */
@Injectable()
export class StaffPapersChips {
  constructor(
    private readonly people: StaffPeopleRepo,
    private readonly kinds: StaffKindsRepo,
  ) {}

  async of(ids: readonly string[], clock: AcademyClock): Promise<Chips> {
    return ids.length === 0 ? new Map() : this.chips({ leader: null, ids: [...ids] }, clock);
  }

  /** Everybody still working, or only one leader's people. */
  ofWorking(leader: string | null, clock: AcademyClock): Promise<Chips> {
    return this.chips({ leader, ids: null }, clock);
  }

  /** Everybody who has left, or only one leader's people. */
  ofLeft(leader: string | null, clock: AcademyClock): Promise<Chips> {
    return this.chips({ leader, ids: null, left: true }, clock);
  }

  /** What one person reads of the own papers. */
  async own(id: string, clock: AcademyClock): Promise<PapersChip> {
    const [held] = await this.inputs({ leader: null, ids: [id] }, clock);
    return held === undefined ? { state: 'complete' } : ownPapersChip(held.input, clock);
  }

  private async chips(ask: StaffFactsAsk, clock: AcademyClock): Promise<Chips> {
    const people = await this.inputs(ask, clock);
    return new Map(people.map(({ id, input }) => [id, papersChip(input, clock)]));
  }

  private async inputs(ask: StaffFactsAsk, clock: AcademyClock) {
    const [facts, kinds] = await Promise.all([this.people.facts(ask, clock), this.kinds.all()]);
    return facts.map(({ member_id: id, ...held }) => ({ id, input: { kinds, ...held } }));
  }
}
