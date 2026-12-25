import type { BroadcastState } from '@ab/shared';

/** A tab of the list: every campaign, or one state. */
export type CampaignsTab = 'all' | Extract<BroadcastState, 'draft' | 'running' | 'done'>;
