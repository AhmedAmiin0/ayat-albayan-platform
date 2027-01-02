import { staffPaperKindSchema, type PaperKindRule } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';

const RULE = 'id, key, name_ar, name_en, audience, required, remind_days, keep_months, active';
const KINDS_MAX = 200;
const rules = z.array(
  staffPaperKindSchema.pick({
    ...{ id: true, key: true, name_ar: true, name_en: true },
    ...{ audience: true, required: true, remind_days: true, keep_months: true, active: true },
  }),
);

/** The rules of the paper kinds, the switched-off ones with their flag. */
@Injectable()
export class StaffKindsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async all(): Promise<PaperKindRule[]> {
    const res = await this.db
      .from('staff_paper_kinds')
      .select(RULE)
      .order('position')
      .order('id')
      .limit(KINDS_MAX);
    return rules.parse(rows(res));
  }
}
