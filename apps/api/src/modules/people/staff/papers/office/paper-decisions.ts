import type { StaffPaper, StaffPaperAccept, StaffPaperError } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { StaffPaperFiles } from '@/modules/people/staff/papers/files';
import { StaffPapersView } from '@/modules/people/staff/papers/shown';
import {
  foundPaper,
  StaffPapersRepo,
  type StaffPaperRef,
} from '@/modules/people/staff/papers/store';
import { StaffJournal } from '@/modules/people/staff/records';

const NOT_WAITING: StaffPaperError = 'paper_not_waiting';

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
    foundPaper(await this.papers.one(ref));
    if (!(await this.papers.accept(ref, body, actorId))) throw conflict(NOT_WAITING);
    const line = { actorId, entityId: ref.memberId, fields: body };
    await this.journal.write({ ...line, action: 'paper_accept' });
    return this.view.officeOne(ref);
  }

  /** The file first: while it is still there the row must say so. */
  async remove(ref: StaffPaperRef, actorId: string): Promise<void> {
    const { path } = foundPaper(await this.papers.one(ref));
    await this.files.remove(path);
    await this.papers.hide(ref);
    await this.journal.write({ actorId, entityId: ref.memberId, action: 'paper_delete' });
  }
}
