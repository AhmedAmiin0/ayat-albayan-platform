import { priceListVersionSchema } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { TtlCache } from '@/common/infra/cache/ttl-cache';
import { PriceListsRepo } from './price-lists.repo';
import type { PriceListRecord, PriceListRow, PublishPriceListInput } from './price-tables.types';

/**
 * Only the API copy that runs jobs drains the outbox, so the published event resets this copy
 * at once and every other copy sees a new version within the TTL. Reads (calculator, PDF, the
 * website) may lag by that much; a package never does, it reads past the cache (forStudent).
 */
export const PRICE_CACHE_TTL_MS = 60_000;

const parsed = (row: PriceListRecord): PriceListRow => priceListVersionSchema.parse(row);

/** The price versions the API prices from (docs/71 Part 4): current, a student's, any by id. */
@Injectable()
export class PriceTables {
  private readonly newest = new TtlCache(PRICE_CACHE_TTL_MS, () => this.readCurrent());

  constructor(private readonly repo: PriceListsRepo) {}

  current(): Promise<PriceListRow> {
    return this.newest.get();
  }

  reset(): void {
    this.newest.clear();
  }

  async byId(id: string): Promise<PriceListRow | null> {
    const row = await this.repo.byId(id);
    return row && parsed(row);
  }

  /**
   * The student's pinned version; a student not pinned yet (or unknown) gets the newest one, read
   * fresh: a first package pins it, so a cached older version would pin a new student to it.
   */
  async forStudent(studentId: string): Promise<PriceListRow> {
    const pinned = (await this.repo.studentPin(studentId))?.price_list_id;
    const own = pinned ? await this.byId(pinned) : null;
    return own ?? this.readCurrent();
  }

  /** A student's first package pins the version it was priced from; later ones never move it. */
  pinFirst(studentId: string, row: PriceListRow): Promise<void> {
    return this.pinIdIfUnset(studentId, row.id);
  }

  pinIdIfUnset(studentId: string, priceListId: string): Promise<void> {
    return this.repo.pinIfUnset(studentId, priceListId);
  }

  async versions(): Promise<PriceListRow[]> {
    return (await this.repo.versions()).map(parsed);
  }

  async publish(input: PublishPriceListInput): Promise<PriceListRow> {
    const row = parsed(await this.repo.publish(input));
    this.reset();
    return row;
  }

  private async readCurrent(): Promise<PriceListRow> {
    const row = await this.repo.current();
    if (!row) throw new Error('price_list_missing');
    return parsed(row);
  }
}
