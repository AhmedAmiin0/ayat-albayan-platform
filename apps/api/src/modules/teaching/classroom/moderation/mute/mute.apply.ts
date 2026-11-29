import type { MuteSource } from '@ab/schedule';
import { HttpException, HttpStatus } from '@nestjs/common';
import type { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { muteTrack } from '@/modules/teaching/classroom/livekit/livekit-api.mute';
import { callLivekit } from '@/modules/teaching/classroom/moderation/moderation.livekit';

export const cannotMute = (): HttpException =>
  new HttpException({ code: 'cannot_mute', message: 'cannot_mute' }, HttpStatus.FORBIDDEN);

export function applyMute(
  livekit: LivekitApi,
  input: { room: string; identity: string; source: MuteSource },
): Promise<void> {
  return callLivekit(() => muteTrack(livekit, input));
}
