import {
  crmAnswerManageRoutes as manage,
  type CrmKnowledgeItem,
  type CrmKnowledgeList,
} from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { AnswersController } from '@/modules/messaging/numbers/crm/ai/section';
import { KnowledgeService } from './knowledge.service';

@AnswersController()
export class KnowledgeController {
  constructor(private readonly knowledge: KnowledgeService) {}

  @Route(manage.knowledge)
  list(): Promise<CrmKnowledgeList> {
    return this.knowledge.list();
  }

  @Route(manage.addKnowledge)
  @HttpCode(201)
  add(
    @RouteInput() { body }: RouteInputOf<typeof manage.addKnowledge>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmKnowledgeItem> {
    return this.knowledge.add(body, user.id);
  }

  @Route(manage.editKnowledge)
  edit(
    @RouteInput() { params, body }: RouteInputOf<typeof manage.editKnowledge>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmKnowledgeItem> {
    return this.knowledge.edit(params.id, body, user.id);
  }

  @Route(manage.removeKnowledge)
  @HttpCode(204)
  remove(
    @RouteInput() { params, query }: RouteInputOf<typeof manage.removeKnowledge>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.knowledge.remove(params.id, query.version, user.id);
  }
}
