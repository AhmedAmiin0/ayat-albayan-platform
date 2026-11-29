import { canGrantShare, lessonRoomName } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import {
  asJoinRole,
  assertConfigured,
} from '@/modules/teaching/classroom/moderation/moderation.livekit';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { ModerationRepo } from '@/modules/teaching/classroom/moderation/moderation.repo';
import type { ShareGrantInput } from './share-grant.types';
import { applyShare, cannotGrant } from './share-grant.apply';

/** Nothing is stored: the share permission lives on the LiveKit participant and ends with it. */
@Injectable()
export class ShareGrantService {
  constructor(
    private readonly roles: LessonRoleService,
    private readonly moderation: ModerationRepo,
    private readonly livekit: LivekitApi,
  ) {}

  /** 204; 400 body, 404 participant_not_found, 403 cannot_grant_share, 503, 502. */
  async lesson(input: ShareGrantInput): Promise<void> {
    assertConfigured(this.livekit);
    const { allow } = input;
    const { lesson, role } = await this.roles.resolve(input.user, input.id);
    const target = await this.moderation.participant(lesson.id, input.identity);
    if (!target) throw notFound('participant_not_found');
    if (!canGrantShare(role, asJoinRole(target.role))) throw cannotGrant();
    await applyShare(this.livekit, {
      room: lessonRoomName(lesson.id),
      identity: target.identity,
      allow,
    });
  }
}
