import type { StaffImportSkip } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { conflict, notFound } from '@/common/http/errors';
import { StaffJournal } from '@/modules/people/staff/records/access';
import {
  StaffMembersRepo,
  type StaffLink,
  type StaffPersonRow,
} from '@/modules/people/staff/records/store';
import type { StaffCreateBody, StaffPatchBody } from './file.types';
import { personChange } from './person-change';

const LINK_ERRORS: Readonly<Record<StaffImportSkip, () => Error>> = {
  not_found: () => notFound('person_not_found'),
  login_mismatch: () => conflict('login_mismatch'),
  already_there: () => conflict('person_taken'),
};

const linkOf = ({ teacher_id, profile_id }: StaffCreateBody): StaffLink | null =>
  teacher_id || profile_id
    ? { teacher_id: teacher_id ?? null, profile_id: profile_id ?? null }
    : null;

/** Writes one person and the line that says who did. */
@Injectable()
export class StaffMemberWriter {
  constructor(
    private readonly members: StaffMembersRepo,
    private readonly journal: StaffJournal,
  ) {}

  async create(body: StaffCreateBody, actorId: string): Promise<string> {
    await this.assertOnePerson(linkOf(body));
    const memberId = await this.members.insert(body, actorId);
    await this.journal.write({ actorId, entityId: memberId, action: 'create', fields: body });
    return memberId;
  }

  async patch(person: StaffPersonRow, body: StaffPatchBody, actorId: string): Promise<void> {
    const { version, ...change } = body;
    const { link, fields } = personChange(person, change);
    await this.assertOnePerson(link);
    const patch = { ...change, ...fields };
    const saved = await this.members.update({ id: person.id, version, patch });
    if (!saved) throw conflict('changed');
    await this.journal.write({ actorId, entityId: person.id, action: 'update', fields: change });
  }

  async remove(memberId: string, actorId: string): Promise<void> {
    await this.members.remove(memberId);
    await this.journal.write({ actorId, entityId: memberId, action: 'delete' });
  }

  /** A family's login and a test account are refused too, as people who are not there. */
  private async assertOnePerson(link: StaffLink | null): Promise<void> {
    const problem = link === null ? null : await this.members.linkProblem(link);
    if (problem !== null) throw LINK_ERRORS[problem]();
  }
}
