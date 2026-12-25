import type { AcademyClock, StaffListState } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { StaffReader } from '@/modules/people/staff/records/access';
import { StaffFaces, StaffPapersChips } from '@/modules/people/staff/records/shown';
import type { StaffPageRow } from '@/modules/people/staff/records/store';
import type { StaffChips, StaffListExtras } from './list.types';

const NO_CHIPS: StaffChips = new Map();

/** What a page shows beside its rows: the papers, only for a caller who may see them, and faces. */
@Injectable()
export class StaffListShown {
  constructor(
    private readonly papers: StaffPapersChips,
    private readonly people: StaffFaces,
  ) {}

  /** Of everybody working for any list, because its count needs them. */
  async chips(
    { leader, sees }: StaffReader,
    state: StaffListState,
    clock: AcademyClock,
  ): Promise<StaffChips> {
    if (!sees.papers) return NO_CHIPS;
    const left = state === 'left' ? [this.papers.ofLeft(leader, clock)] : [];
    const read = await Promise.all([this.papers.ofWorking(leader, clock), ...left]);
    return new Map(read.flatMap((chips) => [...chips]));
  }

  async faces(rows: readonly StaffPageRow[]): Promise<Pick<StaffListExtras, 'photos' | 'leaders'>> {
    const [photos, leaders] = await Promise.all([
      this.people.photos(rows.map((row) => ({ ...row, id: row.member_id }))),
      this.people.named(rows.map((row) => row.leader_id)),
    ]);
    return { photos, leaders };
  }
}
