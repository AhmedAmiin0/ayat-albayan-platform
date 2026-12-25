import { crmAnswerManageRoutes as manage, type CrmAnswerUse } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';
import { UseService } from './use.service';

@ApiBearerAuth()
@CrmSection('ai')
@Controller()
export class UseController {
  constructor(private readonly use: UseService) {}

  @Route(manage.use)
  month(@RouteInput() { query }: RouteInputOf<typeof manage.use>): Promise<CrmAnswerUse> {
    return this.use.month(query.month);
  }
}
