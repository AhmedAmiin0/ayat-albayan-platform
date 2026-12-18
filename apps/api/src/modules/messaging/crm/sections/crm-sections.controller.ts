import { crmSectionRoutes as routes, type CrmSectionsView } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSectionsService } from './crm-sections.service';

/** the communication sections page: the CRM section switches (docs/77 §5, R-LEAD-02). */
@ApiBearerAuth()
@Controller()
export class CrmSectionsController {
  constructor(private readonly sections: CrmSectionsService) {}

  @Route(routes.view)
  view(): Promise<CrmSectionsView> {
    return this.sections.view();
  }

  @Route(routes.save)
  save(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.save>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmSectionsView> {
    return this.sections.save({ section: params.section, on: body.on }, user.id);
  }
}
