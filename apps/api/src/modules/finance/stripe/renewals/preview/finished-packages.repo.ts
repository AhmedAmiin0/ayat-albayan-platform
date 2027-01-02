import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { MAX_ROWS, readChunked } from '@/common/db/read-all';
import type { FinishedLately, FinishedPackage } from './preview.types';

/** Read before the packages the job never notes are left out; one page of the database. */
const SCAN = MAX_ROWS;

/** The packages that finished lately, for the list an admin reads. */
@Injectable()
export class FinishedPackagesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * The newest first, and how many there are; free, trial and cancelled ones left out, as in
   * note_finished_packages.
   */
  async lately({ since, most }: { since: string; most: number }): Promise<FinishedLately> {
    const ended = rows(
      await this.db
        .from('v_subscription_balance')
        .select('subscription_id, ended_at')
        .lte('remaining', 0)
        .gte('ended_at', since)
        .order('ended_at', { ascending: false })
        .order('subscription_id')
        .limit(SCAN),
    ).flatMap(({ subscription_id, ended_at }) =>
      subscription_id && ended_at ? [{ subscription_id, ended_at }] : [],
    );
    const sold = await this.sold(ended.map((p) => p.subscription_id));
    const all: FinishedPackage[] = ended.filter((p) => sold.has(p.subscription_id));
    return { packages: all.slice(0, most), total: all.length };
  }

  private async sold(ids: readonly string[]): Promise<ReadonlySet<string>> {
    const found = await readChunked(ids, (chunk) =>
      this.db
        .from('subscriptions')
        .select('id')
        .in('id', chunk)
        .gt('price', 0)
        .not('status', 'in', '(cancelled,trial)'),
    );
    return new Set(found.map((s) => s.id));
  }
}
