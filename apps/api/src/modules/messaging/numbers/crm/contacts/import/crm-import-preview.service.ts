import { summarizePlan, type CrmImport, type CrmImportSettings } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict } from '@/common/http/errors';
import { CrmImportsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmImportFilesService } from './crm-import-files.service';
import { CrmImportChoices } from './crm-import.choices';
import { CrmImportPlanner } from './crm-import.planner';

/**
 * PUT /crm/contact-imports/:id: the step 3 summary from the planner the run uses too, so the
 * numbers match. Only the choices and the summary are written; 409 import_started once run.
 */
@Injectable()
export class CrmImportPreviewService {
  constructor(
    private readonly files: CrmImportFilesService,
    private readonly choices: CrmImportChoices,
    private readonly planner: CrmImportPlanner,
    private readonly imports: CrmImportsRepo,
  ) {}

  async preview(input: {
    id: string;
    settings: CrmImportSettings;
    user: AuthUser;
  }): Promise<CrmImport> {
    const record = await this.files.record(input.id, input.user);
    await this.choices.assert(input.settings);
    const planned = await this.planner.plan(record, input.settings);
    const summary = summarizePlan(planned.plan, planned.matches, input.settings.rule);
    const saved = await this.imports.preview(input.id, { ...input.settings, summary });
    if (saved === null) throw conflict('import_started');
    return this.files.view(saved);
  }
}
