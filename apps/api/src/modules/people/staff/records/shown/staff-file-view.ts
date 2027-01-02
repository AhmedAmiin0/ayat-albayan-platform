import { staffFileSchema, type AcademyClock, type StaffFile } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { asResponse } from '@/common/http/returns';
import { StaffClock, type StaffSees } from '@/modules/people/staff/records/access';
import type { StaffPersonRow } from '@/modules/people/staff/records/store';
import { departmentRef } from './department-ref';
import { StaffContractsView } from './staff-contracts-view';
import { StaffFaces } from './staff-faces';
import { StaffPapersChips } from './staff-papers-chips';

/** A whole file as one caller sees it: what they hold no key for is neither read nor sent. */
@Injectable()
export class StaffFileView {
  constructor(
    private readonly clock: StaffClock,
    private readonly contracts: StaffContractsView,
    private readonly papers: StaffPapersChips,
    private readonly faces: StaffFaces,
  ) {}

  async of(person: StaffPersonRow, sees: StaffSees): Promise<StaffFile> {
    const clock = await this.clock.read();
    const [photos, leaders, seen] = await Promise.all([
      this.faces.photos([person]),
      this.faces.named([person.leader_id]),
      this.seen(person.id, { sees, clock }),
    ]);
    const { department_id: _, department_name: _name, leader_id, ...fields } = person;
    return asResponse(staffFileSchema, {
      ...fields,
      avatar_url: photos.get(person.id) ?? null,
      department: departmentRef(person),
      manager: leaders.get(leader_id ?? '') ?? null,
      ...seen,
    });
  }

  private async seen(
    id: string,
    { sees, clock }: { sees: StaffSees; clock: AcademyClock },
  ): Promise<Pick<StaffFile, 'contracts' | 'papers'>> {
    const [contracts, chips] = await Promise.all([
      sees.contracts ? this.contracts.ofMember(id, clock) : undefined,
      sees.papers ? this.papers.of([id], clock) : undefined,
    ]);
    const papers = chips?.get(id);
    return { ...(contracts ? { contracts } : {}), ...(papers ? { papers } : {}) };
  }
}
