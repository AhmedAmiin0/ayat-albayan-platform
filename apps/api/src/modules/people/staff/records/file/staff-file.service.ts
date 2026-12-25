import type { StaffFile } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { StaffAccess } from '@/modules/people/staff/records/access';
import { StaffFileView } from '@/modules/people/staff/records/shown';
import type { StaffCreateBody, StaffPatchBody } from './file.types';
import { StaffMemberWriter } from './staff-member.writer';

/** One person's file (docs/81-hr.md §6). */
@Injectable()
export class StaffFileService {
  constructor(
    private readonly access: StaffAccess,
    private readonly view: StaffFileView,
    private readonly writer: StaffMemberWriter,
  ) {}

  async one(id: string, user: AuthUser): Promise<StaffFile> {
    const { person, reader } = await this.access.toRead(user, id);
    return this.view.of(person, reader.sees);
  }

  async create(body: StaffCreateBody, user: AuthUser): Promise<StaffFile> {
    return this.written(await this.writer.create(body, user.id), user);
  }

  async patch(id: string, body: StaffPatchBody, user: AuthUser): Promise<StaffFile> {
    await this.writer.patch(await this.access.toWrite(user, id), body, user.id);
    return this.written(id, user);
  }

  async remove(id: string, user: AuthUser): Promise<void> {
    await this.access.toWrite(user, id);
    await this.writer.remove(id, user.id);
  }

  /** The file as it stands now, cut to what the writer may see. */
  private async written(id: string, user: AuthUser): Promise<StaffFile> {
    return this.view.of(await this.access.toWrite(user, id), this.access.sees(user));
  }
}
