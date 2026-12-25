import type { StaffEnd, StaffFile } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict } from '@/common/http/errors';
import { StaffAccess, StaffJournal } from '@/modules/people/staff/records/access';
import { StaffFileView } from '@/modules/people/staff/records/shown';
import { StaffMembersRepo } from '@/modules/people/staff/records/store';

/** The last day of somebody's work (docs/81-hr.md §6). It closes nothing but the contract. */
@Injectable()
export class StaffEndingService {
  constructor(
    private readonly access: StaffAccess,
    private readonly members: StaffMembersRepo,
    private readonly view: StaffFileView,
    private readonly journal: StaffJournal,
  ) {}

  async end(id: string, body: StaffEnd, user: AuthUser): Promise<StaffFile> {
    await this.access.toWrite(user, id);
    const { version, ended_on: day, end_kind: kind } = body;
    const saved = await this.members.end({ id, version, day, kind });
    if (!saved) throw conflict('changed');
    await this.journal.write({ actorId: user.id, entityId: id, action: 'end' });
    return this.file(id, user);
  }

  /** Taking back an end that is not there changes nothing, so asking twice is harmless. */
  async undo(id: string, user: AuthUser): Promise<StaffFile> {
    await this.access.toWrite(user, id);
    const undone = await this.members.undoEnd(id);
    if (undone) await this.journal.write({ actorId: user.id, entityId: id, action: 'end_undo' });
    return this.file(id, user);
  }

  private async file(id: string, user: AuthUser): Promise<StaffFile> {
    return this.view.of(await this.access.toWrite(user, id), this.access.sees(user));
  }
}
