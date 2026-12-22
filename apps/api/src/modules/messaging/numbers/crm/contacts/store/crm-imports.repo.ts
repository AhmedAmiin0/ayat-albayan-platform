import type { Json } from '@ab/db';
import type { CrmHandle } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, rows } from '@/common/db/errors';
import { MAX_ROWS } from '@/common/db/read-all';
import { chunks } from './chunks';
import type { CrmImportRecord, CrmImportUpload } from './store.types';

const IMPORT =
  'id, created_by, file_name, status, columns, row_count, settings, totals, created_at, finished_at';
const RUNS_PER_PASS = 5;

/**
 * contact_imports (migration 20261229000110) and the import's SQL functions (170): the parsed
 * rows only, never the file; readable by contacts.import holders, written by the service role.
 */
@Injectable()
export class CrmImportsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The import and its rows; rows are inserted in batches, and a failed batch drops it all. */
  async create(upload: CrmImportUpload): Promise<CrmImportRecord> {
    const head = { created_by: upload.by, file_name: upload.fileName, columns: upload.columns };
    const made: CrmImportRecord = maybe(
      await this.db
        .from('contact_imports')
        .insert({ ...head, row_count: upload.rows.length })
        .select(IMPORT)
        .single(),
    );
    const cells = upload.rows.map((r, i) => ({ import_id: made.id, row_no: i + 1, cells: [...r] }));
    const writes = chunks(cells, MAX_ROWS).map((batch) =>
      this.db.from('contact_import_rows').insert(batch),
    );
    const failed = (await Promise.all(writes)).find((w) => w.error !== null);
    if (failed === undefined) return made;
    done(await this.db.from('contact_imports').delete().eq('id', made.id));
    done(failed);
    return made;
  }

  async one(id: string): Promise<CrmImportRecord | null> {
    return maybe(await this.db.from('contact_imports').select(IMPORT).eq('id', id).maybeSingle());
  }

  /** The wizard's choices and the summary; only while nothing has run (null otherwise). */
  async preview(id: string, settings: Json): Promise<CrmImportRecord | null> {
    return maybe(
      await this.db
        .from('contact_imports')
        .update({ status: 'previewed', settings })
        .eq('id', id)
        .in('status', ['uploaded', 'previewed'])
        .select(IMPORT)
        .maybeSingle(),
    );
  }

  /** previewed → running, once: a second click finds no previewed row and gets null. */
  async start(id: string): Promise<CrmImportRecord | null> {
    return maybe(
      await this.db
        .from('contact_imports')
        .update({ status: 'running', started_at: new Date().toISOString() })
        .eq('id', id)
        .eq('status', 'previewed')
        .select(IMPORT)
        .maybeSingle(),
    );
  }

  async fail(id: string): Promise<void> {
    done(
      await this.db
        .from('contact_imports')
        .update({ status: 'failed' })
        .eq('id', id)
        .eq('status', 'running'),
    );
  }

  /** The runs to carry on, oldest first. */
  async running(): Promise<CrmImportRecord[]> {
    return rows(
      await this.db
        .from('contact_imports')
        .select(IMPORT)
        .eq('status', 'running')
        .order('started_at')
        .limit(RUNS_PER_PASS),
    );
  }

  /** One chunk (≤ 200 rows); a row no longer pending is skipped by SQL. */
  async apply(input: { id: string; rows: Json; by: string }) {
    return rows(
      await this.db.rpc('crm_contacts_import_apply', {
        p_import: input.id,
        p_rows: input.rows,
        p_by: input.by,
      }),
    );
  }

  /** The count report, status finished and contact.import_finished once. */
  async finish(id: string): Promise<Json> {
    return maybe(await this.db.rpc('crm_contacts_import_finish', { p_import: id }));
  }

  /**
   * Which numbers and handles already belong to a contact ('phone:…', '<channel>:…' keys). The
   * keys go in batches: a set-returning RPC is cut at PostgREST's max_rows.
   */
  async match(input: { phones: readonly string[]; handles: readonly CrmHandle[] }) {
    const asks = [
      ...chunks(input.phones, MAX_ROWS).map((phones) => ({ phones, handles: [] })),
      ...chunks(input.handles, MAX_ROWS).map((handles) => ({ phones: [], handles })),
    ];
    const found = await Promise.all(
      asks.map((ask) =>
        this.db.rpc('crm_contacts_import_match', {
          p_phones: ask.phones,
          p_handles: ask.handles,
        }),
      ),
    );
    return new Set(found.flatMap((res) => rows(res).map((r) => r.key)));
  }

  /** The salespeople and their last assignment: the inbox's turn order. */
  async turns() {
    return rows(await this.db.rpc('crm_inbox_turns'));
  }
}
