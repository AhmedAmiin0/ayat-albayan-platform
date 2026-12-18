import { Module } from '@nestjs/common';
import { CrmSectionsController } from './crm-sections.controller';
import { CrmSectionsRepo } from './crm-sections.repo';
import { CrmSectionsService } from './crm-sections.service';
import { CrmSectionsSettings } from './crm-sections.settings';

/** GET / PUT /admin/crm/sections; DB, settings and audit come from the global modules. */
@Module({
  controllers: [CrmSectionsController],
  providers: [CrmSectionsRepo, CrmSectionsService, CrmSectionsSettings],
})
export class CrmSectionsModule {}
