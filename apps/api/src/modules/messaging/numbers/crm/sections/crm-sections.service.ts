import { CRM_SECTION_KEY } from '@ab/settings';
import {
  crmSectionsView,
  type CrmSectionError,
  type CrmSectionsView,
  type CrmSectionToggle,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import { httpError } from '@/common/http/errors';
import { CrmSectionsRepo } from './crm-sections.repo';
import { CrmSectionsSettings } from './crm-sections.settings';

const refuse = (code: CrmSectionError) => httpError(409, code);

/**
 * GET / PUT /admin/crm/sections (docs/77 §5): the ten switches. Turning one off never deletes
 * data; Instagram and Messenger turn on only once an enabled account of their channel exists.
 */
@Injectable()
export class CrmSectionsService {
  constructor(
    private readonly settings: CrmSectionsSettings,
    private readonly repo: CrmSectionsRepo,
    private readonly audit: AuditService,
  ) {}

  async view(): Promise<CrmSectionsView> {
    const [values, connected] = await Promise.all([this.settings.read(), this.repo.connected()]);
    return crmSectionsView(values, connected);
  }

  async save({ section, on }: CrmSectionToggle, actorId: string): Promise<CrmSectionsView> {
    const before = await this.view();
    const was = before.sections.find((s) => s.section === section);
    if (on && was?.locked === true) throw refuse('crm_channel_not_connected');
    await this.settings.write({ [CRM_SECTION_KEY[section]]: on }, actorId);
    await this.audit.record({
      actorId,
      entity: 'settings',
      entityId: SINGLETON_ENTITY_ID,
      action: 'crm_section',
      before: { section, on: was?.on ?? false },
      after: { section, on },
    });
    return this.view();
  }
}
