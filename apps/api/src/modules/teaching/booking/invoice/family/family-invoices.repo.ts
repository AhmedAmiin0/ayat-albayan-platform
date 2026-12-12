import type { TablesInsert } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, rows } from '@/common/db/errors';

type InvoiceInsert = TablesInsert<'invoices'>;

/**
 * The invoices of a group lesson's other families (R-PAY-03). create_booking stores the first
 * family's (guardian_id null); these rows carry their guardian, one per family and request.
 */
@Injectable()
export class FamilyInvoicesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The guardians whose invoice this request already stored: a replay copies none again. */
  async storedFamilies(requestId: string): Promise<string[]> {
    const data = rows(
      await this.db
        .from('invoices')
        .select('guardian_id')
        .eq('client_request_id', requestId)
        .not('guardian_id', 'is', null),
    );
    return data.map((r) => r.guardian_id);
  }

  /** One insert for every family; a family the request already stored is kept as it is. */
  async insert(invoices: readonly InvoiceInsert[]): Promise<void> {
    if (invoices.length === 0) return;
    done(
      await this.db.from('invoices').upsert([...invoices], {
        onConflict: 'client_request_id,guardian_id',
        ignoreDuplicates: true,
      }),
    );
  }
}
