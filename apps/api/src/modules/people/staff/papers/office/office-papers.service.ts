import type {
  SignedUpload,
  StaffPaper,
  StaffPaperCreate,
  StaffPapers,
  StaffPaperUpload,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffPaperAdding } from '@/modules/people/staff/papers/adding';
import { StaffPaperFiles } from '@/modules/people/staff/papers/files';
import { StaffPapersView } from '@/modules/people/staff/papers/shown';
import { StaffJournal, type StaffPersonRow } from '@/modules/people/staff/records';

/** Somebody's papers as the office reads and adds them. */
@Injectable()
export class OfficePapersService {
  constructor(
    private readonly files: StaffPaperFiles,
    private readonly adding: StaffPaperAdding,
    private readonly view: StaffPapersView,
    private readonly journal: StaffJournal,
  ) {}

  list(person: StaffPersonRow): Promise<StaffPapers> {
    return this.view.office(person);
  }

  slot(memberId: string, file: StaffPaperUpload): Promise<SignedUpload> {
    return this.files.slot(memberId, file);
  }

  async add(memberId: string, body: StaffPaperCreate, actorId: string): Promise<StaffPaper> {
    const id = await this.adding.office(memberId, body, actorId);
    await this.journal.write({ actorId, entityId: memberId, action: 'paper_add', fields: body });
    return this.view.officeOne({ memberId, id });
  }
}
