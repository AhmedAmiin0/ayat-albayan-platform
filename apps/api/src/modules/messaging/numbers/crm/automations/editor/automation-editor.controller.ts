import {
  crmAutomationRoutes as routes,
  type AutomationDetail,
  type AutomationRow,
} from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { AutomationsController } from '@/modules/messaging/numbers/crm/automations/access';
import { AutomationEditorService } from './automation-editor.service';

@AutomationsController()
export class AutomationEditorController {
  constructor(private readonly editor: AutomationEditorService) {}

  @Route(routes.read)
  read(
    @RouteInput() { params }: RouteInputOf<typeof routes.read>,
    @CurrentUser() user: AuthUser,
  ): Promise<AutomationDetail> {
    return this.editor.read(user, params.id);
  }

  @Route(routes.save)
  save(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.save>,
    @CurrentUser() user: AuthUser,
  ): Promise<AutomationDetail> {
    return this.editor.save({ user, id: params.id, body });
  }

  @Route(routes.publish)
  @HttpCode(201)
  publish(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.publish>,
    @CurrentUser() user: AuthUser,
  ): Promise<AutomationDetail> {
    return this.editor.publish({ user, id: params.id, body });
  }

  @Route(routes.setState)
  @HttpCode(200)
  setState(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.setState>,
    @CurrentUser() user: AuthUser,
  ): Promise<AutomationRow> {
    return this.editor.setState({ user, id: params.id, body });
  }
}
