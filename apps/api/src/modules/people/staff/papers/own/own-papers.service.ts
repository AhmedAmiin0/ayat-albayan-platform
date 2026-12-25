import type { MyPaperCreate, StaffPaper, StaffPapers } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffPaperAdding } from '@/modules/people/staff/papers/adding';
import { StaffPapersBell } from '@/modules/people/staff/papers/notices';
import { StaffPapersView } from '@/modules/people/staff/papers/shown';
import { StaffJournal, type StaffPersonRow } from '@/modules/people/staff/records';

/** The caller's own papers: what they send waits until the office accepts it. */
@Injectable()
export class OwnPapersService {
  constructor(
    private readonly adding: StaffPaperAdding,
    private readonly view: StaffPapersView,
    private readonly journal: StaffJournal,
    private readonly bell: StaffPapersBell,
  ) {}

  list(own: StaffPersonRow): Promise<StaffPapers> {
    return this.view.own(own);
  }

  async send(memberId: string, body: MyPaperCreate, actorId: string): Promise<StaffPaper> {
    const id = await this.adding.own(memberId, body, actorId);
    await this.journal.write({ actorId, entityId: memberId, action: 'paper_send', fields: body });
    await this.bell.sent({ memberId, actorId });
    return this.view.ownOne({ memberId, id });
  }
}
