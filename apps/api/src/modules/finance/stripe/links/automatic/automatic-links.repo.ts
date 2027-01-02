import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';
import { type LinkRow, SELECT } from '@/modules/finance/stripe/links/payment-links.repo';

const RENEWAL = 'renewal:package_renewals!package_renewals_link_id_fkey!inner(link_id)';
/** As many as the office's own list of links. */
export const LISTED = 200;

/** The payment links the rows of package_renewals stand with (service role, read only). */
@Injectable()
export class AutomaticLinksRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async has(linkId: string): Promise<boolean> {
    const found = await this.db
      .from('package_renewals')
      .select('link_id')
      .eq('link_id', linkId)
      .maybeSingle();
    return maybe(found) !== null;
  }

  /** Newest first, at most 200 a read; null = of any student. */
  async list(studentIds: readonly string[] | null): Promise<LinkRow[]> {
    if (studentIds) return readChunked(studentIds, (ids) => this.newest().in('student_id', ids));
    const { data, error } = await this.newest();
    if (error) throw pgError(error);
    return data;
  }

  private newest() {
    return this.db
      .from('payment_links')
      .select(`${SELECT}, ${RENEWAL}` as const)
      .order('created_at', { ascending: false })
      .limit(LISTED);
  }
}
