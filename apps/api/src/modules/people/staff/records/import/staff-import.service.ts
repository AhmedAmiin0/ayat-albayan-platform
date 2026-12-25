import type { StaffCandidates, StaffImport, StaffImportResult } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffFaces } from '@/modules/people/staff/records/shown';
import { StaffImportRepo } from '@/modules/people/staff/records/store';

/** Teachers and staff logins that have no file yet, never a test account (docs/81-hr.md §6). */
@Injectable()
export class StaffImportService {
  constructor(
    private readonly imports: StaffImportRepo,
    private readonly faces: StaffFaces,
  ) {}

  async candidates(): Promise<StaffCandidates> {
    const found = (await this.imports.candidates()).map((person) => ({
      person,
      id: person.teacher_id ?? person.profile_id ?? '',
    }));
    const photos = await this.faces.photos(found.map(({ person, id }) => ({ ...person, id })));
    return {
      items: found.map(({ person, id }) => ({ ...person, avatar_url: photos.get(id) ?? null })),
    };
  }

  add({ people }: StaffImport, actorId: string): Promise<StaffImportResult> {
    return this.imports.add(people, actorId);
  }
}
