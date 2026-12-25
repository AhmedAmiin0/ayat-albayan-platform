import type { TablesInsert } from '@ab/db';
import type { z } from 'zod';
import type { agoraMonthSchema } from './agora-usage.schemas';

/**
 * This UTC month on Agora (agora_usage, migration 20261229000710): participant minutes, everyone
 * inside now and each finished screen included. `unheard`: rooms opened there and no notification
 * came, so the hours are not being counted.
 */
export type AgoraMonth = z.infer<typeof agoraMonthSchema>;

/** One leave of one number, as Agora reported it; `notice_id` counts it once. */
export type AgoraStay = TablesInsert<'agora_stays'>;

export interface LastSeen {
  joined_at: string | null;
  left_at: string | null;
}
