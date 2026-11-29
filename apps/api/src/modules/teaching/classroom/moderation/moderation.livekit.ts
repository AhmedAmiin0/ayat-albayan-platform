import { JOIN_ROLES, type JoinRole } from '@ab/schedule';
import { BadGatewayException } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';
import { LivekitError, type LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';

export const asJoinRole = (role: string): JoinRole | null =>
  JOIN_ROLES.find((r) => r === role) ?? null;

export function assertConfigured(livekit: LivekitApi): void {
  if (!livekit.configured) throw notConfigured();
}

/** Runs one LiveKit call: 404 participant_not_found when it is gone, 502 for any other failure. */
export async function callLivekit(run: () => Promise<unknown>): Promise<void> {
  try {
    await run();
  } catch (e) {
    if (e instanceof LivekitError && e.code === 'not_found')
      throw notFound('participant_not_found');
    if (e instanceof LivekitError)
      throw new BadGatewayException({ code: 'livekit_error', message: e.message });
    throw e;
  }
}
