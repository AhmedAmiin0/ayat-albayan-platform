import type { LeadStatusCount, LeadStatusCountsQuery } from '@ab/shared';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { OwnNumbers } from '@/modules/messaging/numbers';
import { leadCountsArgs } from './lead-counts.mapper';

const NONE: ReadonlySet<string> = new Set();

/** Leads per status in one grouped read (lead_status_counts), our own numbers left out. */
@Injectable()
export class LeadCountsRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Optional() private readonly own?: OwnNumbers,
  ) {}

  async statusCounts(query: LeadStatusCountsQuery): Promise<LeadStatusCount[]> {
    const own = this.own ? await this.own.phones() : NONE;
    const { data, error } = await this.db.rpc('lead_status_counts', leadCountsArgs(query, own));
    if (error) throw pgError(error);
    return data;
  }
}
