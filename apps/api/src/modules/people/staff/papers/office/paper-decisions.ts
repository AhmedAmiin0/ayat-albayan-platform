import type { PaperSeen, StaffPaper, StaffPaperAccept, StaffPaperError } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { StaffPaperFiles } from '@/modules/people/staff/papers/files';
import { StaffPapersView } from '@/modules/people/staff/papers/shown';
import {
  foundPaper,
  StaffPapersRepo,
  type StaffPaperRef,
  type StaffPaperRow,
} from '@/modules/people/staff/papers/store';
import { StaffJournal } from '@/modules/people/staff/records';

const NOT_WAITING: StaffPaperError = 'paper_not_waiting';
const FILE_GONE: StaffPaperError = 'paper_file_gone';

/** What the office decides about a paper that is there: take it over, or delete it for good. */
@Injectable()
export class PaperDecisions {
  constructor(
    private readonly papers: StaffPapersRepo,
    private readonly files: StaffPaperFiles,
    private readonly view: StaffPapersView,
    private readonly journal: StaffJournal,
  ) {}

  async accept(ref: StaffPaperRef, body: StaffPaperAccept, actorId: string): Promise<StaffPaper> {
    await this.assertFile(foundPaper(await this.papers.one(ref)));
    if (!(await this.papers.accept(ref, body, actorId))) throw conflict(NOT_WAITING);
    const line = { actorId, entityId: ref.memberId, fields: body };
    await this.journal.write({ ...line, action: 'paper_accept' });
    return this.view.officeOne(ref);
  }

  /**
   * The file before the row: while it is still there the row must say so. The claim before both:
   * it keeps an accept from landing between them, which would leave a paper without its file.
   */
  async remove(ref: StaffPaperRef, seen: PaperSeen, actorId: string): Promise<void> {
    const isClaimed = await this.papers.claim(ref, seen);
    const { path } = foundPaper(await this.papers.one(ref));
    if (!isClaimed) throw conflict(NOT_WAITING);
    await this.files.remove(path);
    await this.papers.hide(ref);
    await this.journal.write({ actorId, entityId: ref.memberId, action: 'paper_delete' });
  }

  /** A delete that stopped half way may have taken the file and left the row. */
  private async assertFile({ removing_at, path }: StaffPaperRow): Promise<void> {
    if (removing_at !== null && !(await this.files.isThere(path))) throw conflict(FILE_GONE);
  }
}
