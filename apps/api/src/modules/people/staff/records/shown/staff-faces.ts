import type { StaffPerson } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffPhotos } from '@/common/storage/avatars/staff-photos';
import {
  StaffPeopleRepo,
  type StaffLink,
  type StaffNamedRow,
} from '@/modules/people/staff/records/store';

type Linked = StaffLink & { id: string };

const present = (ids: readonly (string | null)[]): string[] => ids.filter((id) => id !== null);

/** Names and photos of staff rows, for a whole page in one read and one signing call. */
@Injectable()
export class StaffFaces {
  constructor(
    private readonly people: StaffPeopleRepo,
    private readonly signed: StaffPhotos,
  ) {}

  /** Row id → photo: the login's own or its teacher's; for a teacher without a login, theirs. */
  async photos(rows: readonly Linked[]): Promise<ReadonlyMap<string, string>> {
    const withoutLogin = rows.filter((row) => row.profile_id === null);
    const [ofProfiles, ofTeachers] = await Promise.all([
      this.signed.ofProfiles(present(rows.map((row) => row.profile_id))),
      this.signed.ofTeachers(present(withoutLogin.map((row) => row.teacher_id))),
    ]);
    const urlOf = ({ profile_id, teacher_id }: Linked): string | undefined =>
      profile_id === null ? ofTeachers.get(teacher_id ?? '') : ofProfiles.get(profile_id);
    return new Map(
      rows.flatMap((row) => {
        const url = urlOf(row);
        return url === undefined ? [] : [[row.id, url] as const];
      }),
    );
  }

  async of(rows: readonly StaffNamedRow[]): Promise<StaffPerson[]> {
    const photos = await this.photos(rows);
    return rows.map(({ id, name }) => ({ id, name, avatar_url: photos.get(id) ?? null }));
  }

  /** The named people by id, such as the leaders of a page; an empty id is skipped. */
  async named(ids: readonly (string | null)[]): Promise<ReadonlyMap<string, StaffPerson>> {
    const people = await this.of(await this.people.named(present(ids)));
    return new Map(people.map((person) => [person.id, person]));
  }
}
