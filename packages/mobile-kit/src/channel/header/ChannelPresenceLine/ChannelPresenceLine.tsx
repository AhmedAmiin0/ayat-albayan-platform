import { PresenceLabel } from '../../../ui/feedback/PresenceLabel';
import type { ChannelPresenceLineProps } from './ChannelPresenceLine.types';
import { useChannelPresenceLine } from './use-channel-presence-line';

export function ChannelPresenceLine({ refs }: ChannelPresenceLineProps) {
  const { online, text } = useChannelPresenceLine({ refs });
  if (!text) return null;
  return <PresenceLabel testID="channel-presence" text={text} online={online} />;
}
