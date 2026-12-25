import type { StaffMe } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffClock } from '@/modules/people/staff/records/access';
import { departmentRef, StaffFaces, StaffPapersChips } from '@/modules/people/staff/records/shown';
import { StaffDepartmentsRepo, type StaffPersonRow } from '@/modules/people/staff/records/store';

/** What somebody's own staff row says of them; their own papers need no key. */
@Injectable()
export class StaffMeService {
  constructor(
    private readonly clock: StaffClock,
    private readonly departments: StaffDepartmentsRepo,
    private readonly papers: StaffPapersChips,
    private readonly faces: StaffFaces,
  ) {}

  async of(own: StaffPersonRow): Promise<StaffMe> {
    const [leads, chips, photos] = await Promise.all([
      this.departments.ledBy(own.id),
      this.papers.of([own.id], await this.clock.read()),
      this.faces.photos([own]),
    ]);
    const { id, name, role, job_title } = own;
    return {
      ...{ id, name, role, job_title, leads },
      avatar_url: photos.get(id) ?? null,
      department: departmentRef(own),
      papers: chips.get(id) ?? { state: 'complete' },
    };
  }
}
