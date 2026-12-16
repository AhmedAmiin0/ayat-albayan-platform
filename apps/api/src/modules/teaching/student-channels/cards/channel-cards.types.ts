import type { ChannelCard } from '@ab/shared';

/** A card row: sender_role 'system', no sender (migration 20261218000210). */
export interface NewChannelCard {
  channel_id: string;
  sender_profile_id: null;
  sender_role: 'system';
  kind: 'card';
  card: ChannelCard;
  body: string;
}

/** `body`: the plain text an app that cannot draw cards shows instead. */
export interface CardPost {
  lessonId: string;
  card: ChannelCard;
  body: string;
}
