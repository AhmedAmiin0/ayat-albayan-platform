import {
  isAccepted,
  ownPapersChip,
  papersChip,
  type AcademyClock,
  type PapersChip,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import {
  StaffKindsRepo,
  StaffPeopleRepo,
  type StaffFactsAsk,
} from '@/modules/people/staff/records/store';
import type { PapersStand } from './papers-stand.types';

type Chips = ReadonlyMap<string, PapersChip>;
type Stands = ReadonlyMap<string, PapersStand>;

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
  ofWorking(leader: string | null, clock: AcademyClock): Promise<Stands> {
    return this.stands({ leader, ids: null }, clock);
  }

  /** Everybody who has left, or only one leader's people. */
  ofLeft(leader: string | null, clock: AcademyClock): Promise<Stands> {
    return this.stands({ leader, ids: null, left: true }, clock);
  }

  /** What one person reads of the own papers. */
  async own(id: string, clock: AcademyClock): Promise<PapersChip> {
    const [held] = await this.inputs({ leader: null, ids: [id] }, clock);
    return held === undefined ? { state: 'complete' } : ownPapersChip(held.input, clock);
  }

  private async chips(ask: StaffFactsAsk, clock: AcademyClock): Promise<Chips> {
    const stands = await this.stands(ask, clock);
    return new Map([...stands].map(([id, { chip }]) => [id, chip]));
  }

  private async stands(ask: StaffFactsAsk, clock: AcademyClock): Promise<Stands> {
    const people = await this.inputs(ask, clock);
    return new Map(
      people.map(({ id, input }) => [
        id,
        {
          chip: papersChip(input, clock),
          waits: input.papers.some((paper) => !isAccepted(paper)),
        },
      ]),
    );
  }

  private async inputs(ask: StaffFactsAsk, clock: AcademyClock) {
    const [facts, kinds] = await Promise.all([this.people.facts(ask, clock), this.kinds.all()]);
    return facts.map(({ member_id: id, ...held }) => ({ id, input: { kinds, ...held } }));
  }
}
