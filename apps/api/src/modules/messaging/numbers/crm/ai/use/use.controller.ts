import { crmAnswerManageRoutes as manage, type CrmAnswerUse } from '@ab/shared';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { AnswersController } from '@/modules/messaging/numbers/crm/ai/section';
import { UseService } from './use.service';

@AnswersController()
export class UseController {
  constructor(private readonly use: UseService) {}

  @Route(manage.use)
  month(@RouteInput() { query }: RouteInputOf<typeof manage.use>): Promise<CrmAnswerUse> {
    return this.use.month(query.month);
  }
}
