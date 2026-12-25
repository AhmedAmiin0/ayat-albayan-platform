import { staffPaperKindSchema, type StaffPaperKind } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, rows } from '@/common/db/errors';
import { KIND_ERRORS } from './paper.errors';
import type { PaperKindChange, PaperKindFields } from './store.types';

const KIND = `id, key, name_ar, name_en, audience, required, keep_months, remind_days, position,
  active`;
const KINDS_MAX = 200;
const kinds = z.array(staffPaperKindSchema);
const kind = staffPaperKindSchema.nullable();

/** staff_paper_kinds as the settings page reads and writes them. */
@Injectable()
export class PaperKindsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async all(): Promise<StaffPaperKind[]> {
    const res = await this.db
      .from('staff_paper_kinds')
      .select(KIND)
      .order('position')
      .order('id')
      .limit(KINDS_MAX);
    return kinds.parse(rows(res));
  }

  /** After the last one. */
  async insert(fields: PaperKindFields, actorId: string): Promise<StaffPaperKind> {
    const position = (await this.lastPosition()) + 1;
    const res = await this.db
      .from('staff_paper_kinds')
      .insert({ ...fields, position, created_by: actorId })
      .select(KIND)
      .single();
    return staffPaperKindSchema.parse(one(res, KIND_ERRORS));
  }

  /** null when there is no such kind. */
  async update(id: string, change: PaperKindChange): Promise<StaffPaperKind | null> {
    const res = await this.db
      .from('staff_paper_kinds')
      .update(change)
      .eq('id', id)
      .select(KIND)
      .maybeSingle();
    return kind.parse(maybe(res, KIND_ERRORS));
  }

  private async lastPosition(): Promise<number> {
    const res = await this.db
      .from('staff_paper_kinds')
      .select('position')
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle();
    return maybe(res)?.position ?? 0;
  }
}
