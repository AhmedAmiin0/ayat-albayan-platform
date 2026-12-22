import type { CrmImport } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict } from '@/common/http/errors';
import { CrmImportsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmContactImportJob } from './crm-contact-import.job';
import { CrmImportFilesService } from './crm-import-files.service';

const isRunning = (status: string): boolean => status === 'running';

/**
 * POST /crm/contact-imports/:id/run: previewed or failed → running once (a conditional update),
 * so a double click or a retry is a no-op that answers the same import; then the background job
 * is kicked. A failed run continues with its rows still pending. A run still going (a lost
 * kick) is kicked again; rows already done are skipped in SQL.
 */
@Injectable()
export class CrmImportRunService {
  constructor(
    private readonly files: CrmImportFilesService,
    private readonly imports: CrmImportsRepo,
    private readonly job: CrmContactImportJob,
  ) {}

  async run(id: string, user: AuthUser): Promise<CrmImport> {
    const record = await this.files.record(id, user);
    const started = await this.imports.start(id);
    if (started === null && record.status === 'uploaded') throw conflict('import_not_previewed');
    if (started !== null || isRunning(record.status)) await this.job.kick();
    return this.files.view((await this.imports.one(id)) ?? record);
  }
}
