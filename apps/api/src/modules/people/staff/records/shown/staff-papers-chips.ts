import { papersChip, type AcademyClock, type PapersChip } from '@ab/shared';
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

  private async chips(ask: StaffFactsAsk, clock: AcademyClock): Promise<Chips> {
    const [facts, kinds] = await Promise.all([this.people.facts(ask, clock), this.kinds.all()]);
    return new Map(
      facts.map(({ member_id, ...held }) => [member_id, papersChip({ kinds, ...held }, clock)]),
    );
  }
}
