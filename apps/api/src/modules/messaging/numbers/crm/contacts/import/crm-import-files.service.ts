import type { CrmImport, CrmImportUpload } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import {
  CrmFieldsRepo,
  CrmImportRowsRepo,
  CrmImportsRepo,
  type CrmImportRecord,
} from '@/modules/messaging/numbers/crm/contacts/store';
import { invalidCsv, readUpload, toImport } from './rows';

/**
 * The uploaded file and what is read back from it (contacts.import only; another importer's
 * import is fine for a holder). Only the parsed rows are stored, never the file, and no cell is
 * ever logged: the activity log keeps the body's field names only.
 */
@Injectable()
export class CrmImportFilesService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly imports: CrmImportsRepo,
    private readonly rows: CrmImportRowsRepo,
    private readonly fields: CrmFieldsRepo,
  ) {}

  async upload(body: CrmImportUpload, user: AuthUser): Promise<CrmImport> {
    const viewer = this.access.viewer(user);
    const { header, rows } = readUpload(body);
    const [record, fields] = await Promise.all([
      this.imports.create({ by: viewer.id, fileName: body.file_name, columns: header, rows }),
      this.liveFields(),
    ]);
    return toImport(record, { samples: rows[0] ?? [], fields, repeated: 0 });
  }

  async one(id: string, user: AuthUser): Promise<CrmImport> {
    return this.view(await this.record(id, user));
  }

  /** The invalid rows' original cells and why, every cell escaped against formulas. */
  async invalid(id: string, user: AuthUser): Promise<{ filename: string; csv: string }> {
    const record = await this.record(id, user);
    const held = await this.rows.all(id, 'invalid');
    return { filename: `contacts-import-${id}-invalid.csv`, csv: invalidCsv(record.columns, held) };
  }

  async view(record: CrmImportRecord): Promise<CrmImport> {
    const [samples, fields, repeated] = await Promise.all([
      this.rows.first(record.id),
      this.liveFields(),
      this.rows.repeated(record.id),
    ]);
    return toImport(record, { samples, fields, repeated });
  }

  /** An archived field is never guessed for a column. */
  private async liveFields() {
    return (await this.fields.all()).filter((f) => f.archived_at === null);
  }

  async record(id: string, user: AuthUser): Promise<CrmImportRecord> {
    this.access.viewer(user);
    const record = await this.imports.one(id);
    if (record === null) throw notFound('import_not_found');
    return record;
  }
}
