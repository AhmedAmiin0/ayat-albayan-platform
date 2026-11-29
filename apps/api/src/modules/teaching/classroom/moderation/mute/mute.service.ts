import { canMute, lessonRoomName } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import {
  asJoinRole,
  assertConfigured,
} from '@/modules/teaching/classroom/moderation/moderation.livekit';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { ModerationRepo } from '@/modules/teaching/classroom/moderation/moderation.repo';
import type { MuteInput } from './mute.types';
import { applyMute, cannotMute } from './mute.apply';

/** Only someone below the muter (canMute); the participant may turn it back on; nothing stored. */
@Injectable()
export class MuteService {
  constructor(
    private readonly roles: LessonRoleService,
    private readonly moderation: ModerationRepo,
    private readonly livekit: LivekitApi,
  ) {}

  /** 204; 400 body, 404 participant_not_found, 403 cannot_mute, 503, 502. */
  async lesson(input: MuteInput): Promise<void> {
    assertConfigured(this.livekit);
    const { source } = input;
    const { lesson, role } = await this.roles.resolve(input.user, input.id);
    const target = await this.moderation.participant(lesson.id, input.identity);
    if (!target) throw notFound('participant_not_found');
    if (!canMute(role, asJoinRole(target.role))) throw cannotMute();
    await applyMute(this.livekit, {
      room: lessonRoomName(lesson.id),
      identity: target.identity,
      source,
    });
  }
}
