import type { AgoraEnv } from '@/config/env/env.agora';

/** Injection token for Agora's keys (AGORA_*, docs/81 §6); null = no room is on Agora. */
export const AGORA_CONFIG = Symbol('AGORA_CONFIG');

export type AgoraConfig = AgoraEnv | null;

/** A fixed config (tests), or a reader called per use: a saved key applies without a restart. */
export type AgoraConfigSource = AgoraConfig | (() => AgoraConfig);

export const agoraConfigOf = (source: AgoraConfigSource): AgoraConfig =>
  typeof source === 'function' ? source() : source;
