import type { CrmFieldCreate } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import type { CrmFieldRecord, CrmFieldUpdate } from './store.types';

const FIELD = 'id, name, kind, choices, archived_at, position';
const FIELDS_MAX = 200;

/** The name is unique ignoring case and surrounding spaces (custom_fields_name_key). */
const TAKEN: PgErrorMap = {
  constraints: { custom_fields_name_key: () => conflict('field_name_taken') },
};

/** custom_fields: a field's kind is set once; archiving hides it and keeps its values. */
@Injectable()
export class CrmFieldsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async all(): Promise<CrmFieldRecord[]> {
    return rows(
      await this.db
        .from('custom_fields')
        .select(FIELD)
        .order('position')
        .order('name')
        .limit(FIELDS_MAX),
    );
  }

  async one(id: string): Promise<CrmFieldRecord | null> {
    return maybe(await this.db.from('custom_fields').select(FIELD).eq('id', id).maybeSingle());
  }

  async create(input: CrmFieldCreate & { by: string }): Promise<CrmFieldRecord> {
    const row = {
      name: input.name,
      kind: input.kind,
      choices: input.choices,
      created_by: input.by,
    };
    return maybe(await this.db.from('custom_fields').insert(row).select(FIELD).single(), TAKEN);
  }

  /** null when no such field; the kind is never in a patch. */
  async update(id: string, patch: CrmFieldUpdate): Promise<CrmFieldRecord | null> {
    return maybe(
      await this.db.from('custom_fields').update(patch).eq('id', id).select(FIELD).maybeSingle(),
      TAKEN,
    );
  }
}
