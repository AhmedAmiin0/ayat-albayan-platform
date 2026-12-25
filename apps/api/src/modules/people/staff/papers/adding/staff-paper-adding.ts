import {
  isSentByPeople,
  type MyPaperCreate,
  type PaperKindRule,
  type StaffPaperCreate,
  type StaffPaperError,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { badRequest } from '@/common/http/errors';
import { StaffPaperFiles } from '@/modules/people/staff/papers/files';
import { StaffPapersRepo } from '@/modules/people/staff/papers/store';
import { StaffKindsRepo } from '@/modules/people/staff/records';

const refused = (code: StaffPaperError): Error => badRequest(code);

/**
 * The two ways a paper comes in (docs/81-hr.md §6): the office's is accepted at once, the person's
 * own waits. Both answer the new paper's id; a refused paper takes its file with it.
 */
@Injectable()
export class StaffPaperAdding {
  constructor(
    private readonly files: StaffPaperFiles,
    private readonly kinds: StaffKindsRepo,
    private readonly papers: StaffPapersRepo,
  ) {}

  office(memberId: string, body: StaffPaperCreate, actorId: string): Promise<string> {
    const { path, ...paper } = body;
    return this.files.take({ memberId, path }, async (file) => {
      await this.kindInUse(paper.kind_id);
      return this.papers.add(memberId, { ...paper, file }, actorId);
    });
  }

  own(memberId: string, body: MyPaperCreate, actorId: string): Promise<string> {
    const { path, ...paper } = body;
    return this.files.take({ memberId, path }, async (file) => {
      const kind = await this.kindInUse(paper.kind_id);
      if (!isSentByPeople(kind)) throw refused('paper_kind_office');
      return this.papers.send(memberId, { ...paper, file }, actorId);
    });
  }

  private async kindInUse(id: string): Promise<PaperKindRule> {
    const kind = (await this.kinds.all()).find((rule) => rule.id === id && rule.active);
    if (kind === undefined) throw refused('paper_kind_off');
    return kind;
  }
}
