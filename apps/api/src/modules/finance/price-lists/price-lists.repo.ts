import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { conflict } from '@/common/http/errors';
import { done, maybe, one, raisedAs, rows, type PgErrorMap } from '@/common/db/errors';
import type { PriceListRecord, PublishPriceListInput, StudentPin } from './price-tables.types';

const COLUMNS = 'id, version, data, published_at, created_by, note';
/** The admin screen lists versions; a hundred is years of price changes. */
const VERSIONS_MAX = 100;
const PUBLISH_ERRORS: PgErrorMap = { raised: raisedAs(['price_list_stale'], conflict) };

/** All supabase access for `price_lists` and the students' pinned version (docs/71 Part 4). */
@Injectable()
export class PriceListsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async current(): Promise<PriceListRecord | null> {
    const read = this.db.from('price_lists').select(COLUMNS);
    return maybe(await read.order('version', { ascending: false }).limit(1).maybeSingle());
  }

  async byId(id: string): Promise<PriceListRecord | null> {
    return maybe(await this.db.from('price_lists').select(COLUMNS).eq('id', id).maybeSingle());
  }

  async versions(): Promise<PriceListRecord[]> {
    const read = this.db.from('price_lists').select(COLUMNS);
    return rows(await read.order('version', { ascending: false }).range(0, VERSIONS_MAX - 1));
  }

  /** The next version in one transaction with its event; a retried request returns its row. */
  async publish(input: PublishPriceListInput): Promise<PriceListRecord> {
    const args = {
      p_data: input.data,
      p_note: input.note ?? '',
      p_actor: input.actorId,
      p_request: input.requestId,
      p_based_on: input.basedOn,
    };
    return one(await this.db.rpc('publish_price_list', args), PUBLISH_ERRORS);
  }

  async studentPin(studentId: string): Promise<StudentPin | null> {
    const read = this.db.from('students').select('id, price_list_id').eq('id', studentId);
    return maybe(await read.maybeSingle());
  }

  /** A first package pins the version it was priced from; a pinned student keeps its own. */
  async pinIfUnset(studentId: string, priceListId: string): Promise<void> {
    const write = this.db.from('students').update({ price_list_id: priceListId });
    done(await write.eq('id', studentId).is('price_list_id', null));
  }

  /** false: no such student. */
  async setStudentPlan(studentId: string, priceListId: string): Promise<boolean> {
    const write = this.db.from('students').update({ price_list_id: priceListId });
    return maybe(await write.eq('id', studentId).select('id').maybeSingle()) !== null;
  }
}
