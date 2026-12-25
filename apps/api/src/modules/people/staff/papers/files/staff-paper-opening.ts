import type { StaffPaperOpen } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import {
  foundPaper,
  StaffOpensRepo,
  StaffPapersRepo,
  type StaffPaperRef,
} from '@/modules/people/staff/papers/store';
import { StaffPaperFiles } from './staff-paper-files';

/** The only way to a paper's picture: first the line that says who opened it, then the address. */
@Injectable()
export class StaffPaperOpening {
  constructor(
    private readonly papers: StaffPapersRepo,
    private readonly opens: StaffOpensRepo,
    private readonly files: StaffPaperFiles,
  ) {}

  async open(ref: StaffPaperRef, openedBy: string): Promise<StaffPaperOpen> {
    const { id: paperId, path } = foundPaper(await this.papers.one(ref));
    await this.opens.write({ memberId: ref.memberId, paperId, openedBy });
    return { url: await this.files.address(path) };
  }
}
