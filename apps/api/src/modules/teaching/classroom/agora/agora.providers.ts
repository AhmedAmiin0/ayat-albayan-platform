import type { Provider } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { agoraEnv } from '@/config/env/env.agora';
import { AGORA_CONFIG, type AgoraConfigSource } from './agora.config';
import { AGORA_HTTP, AgoraApi } from './rest';
import { AgoraSeats, AgoraSeatsRepo } from './seats';
import { AgoraUsage, AgoraUsageRepo } from './usage';

/** What the joins, the moderation and the seat routes share: provided and exported once. */
export const AGORA_PROVIDERS: Provider[] = [
  // Read per use: AGORA_* may come from the database's integration config (no restart).
  { provide: AGORA_CONFIG, useFactory: (): AgoraConfigSource => () => agoraEnv(loadEnv()) },
  // null: the http core's global fetch (tests bind a double).
  { provide: AGORA_HTTP, useValue: null },
  ...[AgoraSeatsRepo, AgoraSeats, AgoraApi, AgoraUsageRepo, AgoraUsage],
];
