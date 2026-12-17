import { teacherChatRoutes as routes, type TeacherChatView } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { TeacherChatService } from './teacher-chat.service';

/** How teachers talk to families, and from which number (docs/71 Part 2, R-TCH-03). */
@ApiBearerAuth()
@Controller()
export class TeacherChatController {
  constructor(private readonly chats: TeacherChatService) {}

  @Route(routes.view)
  view(): Promise<TeacherChatView> {
    return this.chats.view();
  }

  @Route(routes.save)
  save(
    @RouteInput() { body }: RouteInputOf<typeof routes.save>,
    @CurrentUser() user: AuthUser,
  ): Promise<TeacherChatView> {
    return this.chats.save(body, user.id);
  }
}
