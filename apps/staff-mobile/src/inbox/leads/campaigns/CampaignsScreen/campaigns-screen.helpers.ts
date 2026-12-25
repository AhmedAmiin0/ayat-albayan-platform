import type { BroadcastRow } from '@ab/shared';

export const campaignKey = (row: BroadcastRow): string => row.id;
