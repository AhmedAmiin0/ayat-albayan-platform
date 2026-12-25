// Agora as the server picker sees it (not shipped; excluded from the build by *.fakes.ts).
import { vi } from 'vitest';
import type { AgoraMonth } from '@/modules/teaching/classroom/agora';
import { AGORA } from '@/modules/teaching/classroom/agora/agora.fakes';
import type { Probe } from '@/modules/teaching/classroom/livekit/servers';

export const APP_ID = AGORA.appId;

/** Its keys are saved and nobody is inside unless `over` says so. */
export const agoraFake = (
  over: { configured?: boolean; month?: AgoraMonth; inside?: Probe; appId?: string } = {},
) => ({
  api: {
    configured: over.configured ?? true,
    appId: over.appId ?? APP_ID,
    inside: vi.fn(async (): Promise<Probe> => over.inside ?? 'nobody'),
    closeChannel: vi.fn(async (): Promise<void> => undefined),
  },
  usage: { read: vi.fn(async () => over.month ?? { used_minutes: 0, unheard: false }) },
});
