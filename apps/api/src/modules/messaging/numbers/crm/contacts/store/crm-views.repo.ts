import type { CrmContactFilters } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import type { CrmViewRecord } from './store.types';

const VIEW = 'id, name, filters';
const VIEWS_MAX = 100;

const TAKEN: PgErrorMap = {
  constraints: { contact_views_owner_name_key: () => conflict('view_name_taken') },
};

interface Owned {
  id: string;
  owner: string;
}

/** contact_views: every read and write is bound to its owner, so another's id finds nothing. */
@Injectable()
export class CrmViewsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async mine(owner: string): Promise<CrmViewRecord[]> {
    return rows(
      await this.db
        .from('contact_views')
        .select(VIEW)
        .eq('owner_id', owner)
        .order('created_at')
        .limit(VIEWS_MAX),
    );
  }

  async create(input: { owner: string; name: string; filters: CrmContactFilters }) {
    const row = { owner_id: input.owner, name: input.name, filters: input.filters };
    return maybe(await this.db.from('contact_views').insert(row).select(VIEW).single(), TAKEN);
  }

  /** null when the caller owns no such view. */
  async rename({ id, owner }: Owned, name: string): Promise<CrmViewRecord | null> {
    return maybe(
      await this.db
        .from('contact_views')
        .update({ name })
        .eq('id', id)
        .eq('owner_id', owner)
        .select(VIEW)
        .maybeSingle(),
      TAKEN,
    );
  }

  /** false when the caller owns no such view. */
  async remove({ id, owner }: Owned): Promise<boolean> {
    const res = await this.db
      .from('contact_views')
      .delete()
      .eq('id', id)
      .eq('owner_id', owner)
      .select('id');
    done(res);
    return (res.data ?? []).length > 0;
  }
}
