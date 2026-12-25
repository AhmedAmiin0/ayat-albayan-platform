import type { StaffPaperError, StaffPaperKind, StaffPaperKinds } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import {
  PaperKindsRepo,
  type PaperKindChange,
  type PaperKindFields,
} from '@/modules/people/staff/papers/store';
import { StaffJournal } from '@/modules/people/staff/records';

const ENTITY = 'staff_paper_kinds';
const NOT_FOUND: StaffPaperError = 'paper_kind_not_found';

/** The kinds the academy asks for (docs/81-hr.md §2); one in use is switched off, never deleted. */
@Injectable()
export class PaperKindsService {
  constructor(
    private readonly kinds: PaperKindsRepo,
    private readonly journal: StaffJournal,
  ) {}

  async list(): Promise<StaffPaperKinds> {
    return { items: await this.kinds.all() };
  }

  async create(body: PaperKindFields, actorId: string): Promise<StaffPaperKind> {
    const kind = await this.kinds.insert(body, actorId);
    const line = { actorId, entityId: kind.id, entity: ENTITY, fields: body } as const;
    await this.journal.write({ ...line, action: 'paper_kind_create' });
    return kind;
  }

  async patch(entityId: string, body: PaperKindChange, actorId: string): Promise<StaffPaperKind> {
    const kind = await this.kinds.update(entityId, body);
    if (kind === null) throw notFound(NOT_FOUND);
    const line = { actorId, entityId, entity: ENTITY, fields: body } as const;
    await this.journal.write({ ...line, action: 'paper_kind_update' });
    return kind;
  }
}
