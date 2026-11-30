import { useChannelPresence } from '../../use-channel-presence';
import type { ChannelPresenceLineProps } from './ChannelPresenceLine.types';

export function useChannelPresenceLine({ refs }: ChannelPresenceLineProps) {
  return useChannelPresence(refs);
}
