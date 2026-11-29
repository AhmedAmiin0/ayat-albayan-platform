import { PLAYER_SPEEDS, speedLabel, type PlayerSpeed } from '@ab/client-core';
import type { SpeedKey } from './PlayerControls.types';

export const SPEEDS = PLAYER_SPEEDS.map((s) => ({ value: `${s}` as const, label: speedLabel(s) }));

export const SPEED_OF = Object.fromEntries(PLAYER_SPEEDS.map((s) => [`${s}`, s])) as Record<
  SpeedKey,
  PlayerSpeed
>;
