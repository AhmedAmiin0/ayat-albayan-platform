import { HttpException, HttpStatus } from '@nestjs/common';
import type { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { callLivekit } from '@/modules/teaching/classroom/moderation/moderation.livekit';

export const cannotGrant = (): HttpException =>
  new HttpException(
    { code: 'cannot_grant_share', message: 'cannot_grant_share' },
    HttpStatus.FORBIDDEN,
  );

export function applyShare(
  livekit: LivekitApi,
  input: { room: string; identity: string; allow: boolean },
): Promise<void> {
  return callLivekit(() => livekit.setScreenShare(input));
}
