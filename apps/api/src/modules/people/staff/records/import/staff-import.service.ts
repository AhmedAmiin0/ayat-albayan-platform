import { normalizeArabic } from '@ab/core';
import type { StaffCandidates, StaffImport, StaffImportResult } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffFaces } from '@/modules/people/staff/records/shown';
import { StaffImportRepo } from '@/modules/people/staff/records/store';

/** Many names are written in one word or in two. It is only a hint: an extra match does no harm. */
const nameKey = (name: string): string => normalizeArabic(name).replaceAll(' ', '');

/** Teachers and staff logins that have no file yet, never a test account (docs/81-hr.md §6). */
@Injectable()
export class StaffImportService {
  constructor(
    private readonly imports: StaffImportRepo,
    private readonly faces: StaffFaces,
  ) {}

  async candidates(): Promise<StaffCandidates> {
    const [people, files] = await Promise.all([
      this.imports.candidates(),
      this.imports.withoutAccount(),
    ]);
    const found = people.map((person) => ({
      person,
      id: person.teacher_id ?? person.profile_id ?? '',
    }));
    const photos = await this.faces.photos(found.map(({ person, id }) => ({ ...person, id })));
    const fileOf = new Map(files.map((file) => [nameKey(file.name), file]));
    const items = found.map(({ person, id }) => ({
      ...person,
      avatar_url: photos.get(id) ?? null,
      same_name_file: fileOf.get(nameKey(person.name)) ?? null,
    }));
    return { items };
  }

  add({ people }: StaffImport, actorId: string): Promise<StaffImportResult> {
    return this.imports.add(people, actorId);
  }
}
